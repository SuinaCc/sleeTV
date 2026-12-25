use crate::adapters;
use crate::core::AppCore;
use crate::db;
use crate::error::{codes, AppResult, IpcError};
use crate::model::*;
use crate::jsruntime;
use crate::net::{self, Zone};
use crate::proxy;
use crate::spider::{self, SiteRuntime};
use crate::util::*;
use rusqlite::{params, Connection, OptionalExtension, Row};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Arc;
use std::time::{Duration, Instant};

// ---------------------------------------------------------------------------
// VOD playback resolve
// ---------------------------------------------------------------------------

pub async fn play_resolve(
    core: &Arc<AppCore>,
    site_id: i64,
    item_key: Option<String>,
    line_index: usize,
    episode_index: usize,
) -> AppResult<PlayResolveResult> {
    let ctx = {
        let conn = core.db.lock().unwrap();
        let Some((site, _source, ctx)) = db::site_ctx(&conn, site_id) else {
            return Err(IpcError::new(codes::NOT_FOUND, "站点不存在"));
        };
        if !site.enabled {
            return Err(IpcError::new(codes::SITE_UNAVAILABLE, "站点已停用"));
        }
        if !site.available {
            let code = if site.android_only_fields_ignored { codes::SITE_ANDROID_ONLY } else { codes::SITE_UNAVAILABLE };
            let msg = site.unavailable_reason.unwrap_or_else(|| "站点不可用".to_string());
            return Err(IpcError::new(code, msg));
        }
        ctx
    };

    let detail = {
        // Reuse cached detail when present; otherwise fetch now with the item key.
        let cached = {
            let caches = core.caches.lock().unwrap();
            caches
                .details
                .get(&(site_id, item_key.clone().unwrap_or_default()))
                .filter(|(t, _)| t.elapsed() < Duration::from_secs(1800))
                .map(|(_, d)| d.clone())
        };
        match cached {
            Some(d) => d,
            None => {
                let key = item_key.clone().unwrap_or_default();
                if key.is_empty() {
                    return Err(IpcError::new(codes::INVALID_PARAM, "缺少影片标识"));
                }
                let d = crate::commands::fetch_detail_for_ctx(core, &ctx, &key, "").await?;
                let mut caches = core.caches.lock().unwrap();
                caches.details.insert((site_id, key), (Instant::now(), d.clone()));
                d
            }
        }
    };

    let line_count = detail.lines.len();
    if line_count == 0 {
        return Err(IpcError::new(codes::PLAY_URL_UNKNOWN, "该影片没有可用的播放线路"));
    }
    let li0 = if line_index < line_count { line_index } else { 0 };

    // Some spiders expose a placeholder line first whose `playerContent` never yields a URL
    // (e.g. AppTTGuard's line "播放" returns "{}" after 30s, while its "bf"/"ff"/"lz" lines
    // return real m3u8 links instantly). Try the requested line first; only when it fails to
    // produce a playable URL, fall back to the following distinct lines. Lines whose episode
    // URL is identical to one already tried are skipped so login-gated sources do not double
    // their timeout.
    let runtime = spider::runtime_of(&ctx);
    let max_tries = if runtime == SiteRuntime::Maccms { 1 } else { 4.min(line_count) };
    let mut tried_ep_urls: Vec<String> = Vec::new();
    let mut first_err: Option<IpcError> = None;
    let mut attempt: Option<(usize, AppResult<PlayResolveResult>)> = None;
    for step in 0..max_tries {
        let li = (li0 + step) % line_count;
        let line = &detail.lines[li];
        if line.episodes.is_empty() {
            continue;
        }
        let ei = if episode_index < line.episodes.len() { episode_index } else { 0 };
        let raw_url = line.episodes[ei].url.trim().to_string();
        if raw_url.is_empty() {
            continue;
        }
        // Only dedupe spider lines (a Maccms entry URL is the media URL itself).
        if runtime != SiteRuntime::Maccms && tried_ep_urls.iter().any(|u| u == &raw_url) {
            continue;
        }
        tried_ep_urls.push(raw_url.clone());
        let res = play_resolve_on_line(core, &ctx, &detail, li, episode_index).await;
        match res {
            Ok(r) => {
                attempt = Some((li, Ok(r)));
                break;
            }
            Err(e) => {
                if first_err.is_none() {
                    first_err = Some(e);
                }
            }
        }
    }
    let (_, result) = match attempt {
        Some((li, Ok(r))) => (li, r),
        Some((_, Err(e))) => return Err(e),
        None => return Err(first_err.unwrap_or_else(|| IpcError::new(codes::PLAY_URL_UNKNOWN, "该线路没有可播放的剧集"))),
    };
    Ok(result)
}

/// Resolves one concrete line/episode of an already-loaded detail into a player-ready result.
async fn play_resolve_on_line(
    core: &Arc<AppCore>,
    ctx: &crate::adapters::SiteCtx,
    detail: &Detail,
    li: usize,
    episode_index: usize,
) -> AppResult<PlayResolveResult> {
    let line_count = detail.lines.len();
    let line = &detail.lines[li];
    let episode_count = line.episodes.len();
    if episode_count == 0 {
        return Err(IpcError::new(codes::PLAY_URL_UNKNOWN, "该线路没有可播放的剧集"));
    }
    let ei = if episode_index < episode_count { episode_index } else { 0 };
    let episode = &line.episodes[ei];
    let raw_url = episode.url.trim().to_string();
    if raw_url.is_empty() {
        return Err(IpcError::new(codes::PLAY_URL_UNKNOWN, "播放地址为空"));
    }
    let runtime = spider::runtime_of(ctx);
    let allow_local = runtime == SiteRuntime::JavaSpider;
    let (resolved, spider_headers): (String, Vec<(String, String)>) = match runtime {
        SiteRuntime::Maccms => {
            let u = if raw_url.starts_with("http://") || raw_url.starts_with("https://") {
                raw_url.clone()
            } else {
                resolve_url(&ctx.api_url, &raw_url)
            };
            (u, Vec::new())
        }
        SiteRuntime::JavaSpider => {
            let out = spider::resolve_player(core, ctx, &line.name, &raw_url).await?;
            (out.url, out.headers)
        }
        SiteRuntime::JsSpider => {
            let out = jsruntime::player(core, ctx, &line.name, &raw_url).await?;
            (out.url, out.headers)
        }
        SiteRuntime::Unsupported(r) => return Err(IpcError::new(codes::SITE_UNAVAILABLE, r.clone())),
    };
    let resolved = if resolved.starts_with("http://") || resolved.starts_with("https://") {
        resolved
    } else {
        resolve_url(&ctx.api_url, &resolved)
    };
    let kind = guess_kind(&resolved);
    let base = PlayResolveResult {
        url: resolved.clone(),
        proxy_url: None,
        kind: kind.to_string(),
        session_id: None,
        line_index: li,
        line_name: line.name.clone(),
        episode_index: ei,
        episode_name: episode.name.clone(),
        line_count,
        episode_count,
    };
    if kind == "unsupported" {
        return Ok(base);
    }

    // Spider-supplied headers (e.g. Referer / User-Agent from the playing page) take
    // precedence over the static site headers.
    let mut headers = adapters::parse_site_headers(&ctx.headers_json);
    for (k, v) in spider_headers {
        if let Some(pos) = headers.iter().position(|(hk, _)| hk.eq_ignore_ascii_case(&k)) {
            headers[pos].1 = v;
        } else {
            headers.push((k, v));
        }
    }
    let ua = net::default_ua(core).await;
    let opened = proxy::open_proxy_session(core, &resolved, headers, ua, ctx.tls_risk_acknowledged, 6 * 3600, false, allow_local).await?;
    Ok(PlayResolveResult {
        proxy_url: Some(opened.proxy_url),
        session_id: Some(opened.session_id),
        ..base
    })
}

// ---------------------------------------------------------------------------
// Live channels
// ---------------------------------------------------------------------------

pub struct LiveChannelRow {
    pub channel: LiveChannel,
}

fn row_to_live_channel(r: &Row<'_>) -> rusqlite::Result<LiveChannel> {
    Ok(LiveChannel {
        id: r.get("id")?,
        live_source_id: r.get("live_source_id")?,
        group_id: r.get("group_id")?,
        group_name: r.get("group_name").unwrap_or_default(),
        name: r.get("name")?,
        stream_url: r.get("stream_url")?,
        tvg_id: r.get("tvg_id")?,
        logo: r.get("logo")?,
    })
}

pub fn get_live_channel(conn: &Connection, id: i64) -> Option<LiveChannel> {
    conn.query_row(
        "SELECT c.id, c.live_source_id, c.group_id, COALESCE(g.name, '') AS group_name, c.name, c.stream_url, c.tvg_id, c.logo FROM live_channel c LEFT JOIN live_group g ON g.id = c.group_id WHERE c.id = ?1",
        params![id],
        row_to_live_channel,
    )
    .optional()
    .ok()
    .flatten()
}

pub async fn live_channel_switch(
    core: &Arc<AppCore>,
    channel_id: i64,
    mode: &str,
    request_id: &str,
) -> AppResult<LivePlayback> {
    let mode = if mode == "up" || mode == "down" || mode == "select" { mode } else { "select" };
    let (channel, source_headers) = {
        let conn = core.db.lock().unwrap();
        let Some(ch) = get_live_channel(&conn, channel_id) else {
            return Err(IpcError::new(codes::NOT_FOUND, "频道不存在"));
        };
        let mut headers: Vec<(String, String)> = Vec::new();
        let _ = request_id;
        // Config sources that declared live entries carry no custom headers per channel;
        // keep a hook for future per-live-source headers.
        let _ = &mut headers;
        (ch, headers)
    };
    let target = if mode == "select" {
        channel
    } else {
        let conn = core.db.lock().unwrap();
        let mut stmt = conn
            .prepare("SELECT c.id, c.live_source_id, c.group_id, COALESCE(g.name, '') AS group_name, c.name, c.stream_url, c.tvg_id, c.logo FROM live_channel c LEFT JOIN live_group g ON g.id = c.group_id WHERE c.live_source_id = ?1 ORDER BY c.group_id ASC, c.sort_order ASC, c.id ASC")
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let list: Vec<LiveChannel> = stmt
            .query_map(params![channel.live_source_id], row_to_live_channel)
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?
            .flatten()
            .collect();
        if list.is_empty() {
            return Err(IpcError::new(codes::NOT_FOUND, "频道不存在"));
        }
        let idx = list.iter().position(|c| c.id == channel.id).unwrap_or(0);
        let next = if mode == "up" {
            if idx == 0 { list.len() - 1 } else { idx - 1 }
        } else if idx + 1 >= list.len() {
            0
        } else {
            idx + 1
        };
        list.into_iter().nth(next).unwrap_or(channel)
    };

    let raw = target.stream_url.trim().to_string();
    if raw.is_empty() {
        return Err(IpcError::new(codes::LIVE_SOURCE_INVALID, "频道没有播放地址"));
    }
    let is_http = raw.starts_with("http://") || raw.starts_with("https://");
    let kind = if is_http { guess_kind(&raw) } else { "unsupported" };
    if !is_http {
        core.emit("live:channel-changed", json!({ "channel_id": target.id, "mode": mode, "success": true }));
        return Ok(LivePlayback {
            channel: target,
            url: raw,
            proxy_url: String::new(),
            kind: "unsupported".to_string(),
            session_id: None,
        });
    }
    let ua = net::default_ua(core).await;
    let opened = proxy::open_proxy_session(core, &raw, source_headers, ua, false, 6 * 3600, false, false).await?;
    core.emit("live:channel-changed", json!({ "channel_id": target.id, "mode": mode, "success": true }));
    Ok(LivePlayback {
        channel: target,
        url: raw,
        proxy_url: opened.proxy_url,
        kind: kind.to_string(),
        session_id: Some(opened.session_id),
    })
}

pub fn live_diagnose(error_code: u32, message: &str) -> LiveDiagnose {
    let lower = message.to_ascii_lowercase();
    let source_invalid = matches!(error_code, 2003 | 2005 | 3002 | 3003 | 404)
        || lower.contains("404")
        || lower.contains("not found")
        || lower.contains("invalid")
        || lower.contains("forbidden")
        || lower.contains("403")
        || lower.contains("manifest")
        || lower.contains("解析");
    if source_invalid {
        LiveDiagnose {
            reason_type: "source_invalid".to_string(),
            suggestion: "直播源可能已失效或暂不可用：请尝试切换相邻频道，或更新该直播源订阅后重试。".to_string(),
        }
    } else {
        LiveDiagnose {
            reason_type: "network_error".to_string(),
            suggestion: "网络连接异常：请检查网络后重试，播放器会自动尝试重新连接。".to_string(),
        }
    }
}

// ---------------------------------------------------------------------------
// External players
// ---------------------------------------------------------------------------

fn env_dir(var: &str) -> Option<PathBuf> {
    std::env::var_os(var).map(PathBuf::from)
}

fn find_in_path(names: &[&str]) -> Option<String> {
    let paths = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&paths) {
        for name in names {
            let p = dir.join(name);
            if p.is_file() {
                return Some(p.to_string_lossy().to_string());
            }
        }
    }
    None
}

pub fn resolve_preset_path(key: &str) -> Option<String> {
    let pf = env_dir("ProgramFiles");
    let pf86 = env_dir("ProgramFiles(x86)");
    let local = env_dir("LOCALAPPDATA");
    let mut candidates: Vec<PathBuf> = Vec::new();
    match key {
        "potplayer" => {
            for base in [&pf, &pf86].into_iter().flatten() {
                candidates.push(base.join("DAUM").join("PotPlayer").join("PotPlayerMini64.exe"));
                candidates.push(base.join("PotPlayer").join("PotPlayerMini64.exe"));
            }
            if let Some(l) = &local {
                candidates.push(l.join("Programs").join("DAUM").join("PotPlayer").join("PotPlayerMini64.exe"));
            }
            for c in &candidates {
                if c.is_file() {
                    return Some(c.to_string_lossy().to_string());
                }
            }
            return find_in_path(&["PotPlayerMini64.exe", "PotPlayerMini.exe"]);
        }
        "vlc" => {
            for base in [&pf, &pf86].into_iter().flatten() {
                candidates.push(base.join("VideoLAN").join("VLC").join("vlc.exe"));
            }
            for c in &candidates {
                if c.is_file() {
                    return Some(c.to_string_lossy().to_string());
                }
            }
            return find_in_path(&["vlc.exe"]);
        }
        "mpv" => {
            if let Some(b) = &pf {
                candidates.push(b.join("mpv").join("mpv.exe"));
            }
            if let Some(l) = &local {
                candidates.push(l.join("Programs").join("mpv").join("mpv.exe"));
            }
            for c in &candidates {
                if c.is_file() {
                    return Some(c.to_string_lossy().to_string());
                }
            }
            return find_in_path(&["mpv.exe"]);
        }
        "mpchc" => {
            for base in [&pf, &pf86].into_iter().flatten() {
                candidates.push(base.join("MPC-HC").join("mpc-hc64.exe"));
                candidates.push(base.join("MPC-HC").join("mpc-hc.exe"));
            }
            if let Some(l) = &local {
                candidates.push(l.join("Programs").join("MPC-HC").join("mpc-hc64.exe"));
            }
            for c in &candidates {
                if c.is_file() {
                    return Some(c.to_string_lossy().to_string());
                }
            }
            return find_in_path(&["mpc-hc64.exe", "mpc-hc.exe"]);
        }
        _ => None,
    }
}

fn row_to_profile(r: &Row<'_>) -> rusqlite::Result<ExternalPlayerProfile> {
    let preset_key: Option<String> = r.get("preset_key")?;
    let executable_path: String = r.get("executable_path")?;
    let is_builtin = r.get::<_, i64>("is_builtin")? != 0;
    let is_system = preset_key.as_deref() == Some("system");
    let resolved_path = if !executable_path.trim().is_empty() {
        executable_path.trim().to_string()
    } else if let Some(key) = &preset_key {
        resolve_preset_path(key).unwrap_or_default()
    } else {
        String::new()
    };
    let detected = if is_system {
        true
    } else {
        !resolved_path.is_empty() && Path::new(&resolved_path).is_file()
    };
    Ok(ExternalPlayerProfile {
        id: r.get("id")?,
        preset_key,
        name: r.get("name")?,
        executable_path,
        resolved_path,
        args_template: r.get("args_template")?,
        enabled: r.get::<_, i64>("enabled")? != 0,
        is_builtin,
        sort_order: r.get("sort_order")?,
        detected,
    })
}

const PROFILE_SELECT: &str = "SELECT id, preset_key, name, executable_path, args_template, enabled, is_builtin, sort_order FROM external_player_profile";

pub fn list_profiles(conn: &Connection) -> Vec<ExternalPlayerProfile> {
    let sql = format!("{} ORDER BY sort_order ASC, id ASC", PROFILE_SELECT);
    let mut out = Vec::new();
    if let Ok(mut stmt) = conn.prepare(&sql) {
        if let Ok(rows) = stmt.query_map([], row_to_profile) {
            out.extend(rows.flatten());
        }
    }
    out
}

pub fn get_profile(conn: &Connection, id: i64) -> Option<ExternalPlayerProfile> {
    let sql = format!("{} WHERE id = ?1", PROFILE_SELECT);
    conn.query_row(&sql, params![id], row_to_profile).optional().ok().flatten()
}

#[derive(Debug, Clone, PartialEq)]
enum ArgPart {
    Lit(String),
    Var(String),
}

fn validate_template(template: &str) -> AppResult<Vec<Vec<ArgPart>>> {
    let t = template.trim();
    if t.is_empty() {
        return Err(IpcError::new(codes::PLAYER_TEMPLATE_INVALID, "参数模板不能为空"));
    }
    let chars: Vec<char> = t.chars().collect();
    let mut i = 0usize;
    let mut args: Vec<Vec<ArgPart>> = Vec::new();
    let mut current: Vec<ArgPart> = Vec::new();
    let mut has_token = false;
    let mut has_url = false;
    let mut lit = String::new();
    let push_lit = |current: &mut Vec<ArgPart>, lit: &mut String| {
        if !lit.is_empty() {
            current.push(ArgPart::Lit(std::mem::take(lit)));
        }
    };
    while i < chars.len() {
        let c = chars[i];
        if c.is_whitespace() {
            push_lit(&mut current, &mut lit);
            if !current.is_empty() {
                args.push(std::mem::take(&mut current));
                has_token = false;
            }
            i += 1;
            continue;
        }
        if c == '"' || c == '\'' {
            let quote = c;
            i += 1;
            let mut closed = false;
            while i < chars.len() {
                if chars[i] == quote {
                    closed = true;
                    i += 1;
                    break;
                }
                if chars[i] == '{' {
                    push_lit(&mut current, &mut lit);
                    let Some(end) = chars[i..].iter().position(|x| *x == '}') else {
                        return Err(IpcError::new(codes::PLAYER_TEMPLATE_INVALID, "参数模板中的 { 未闭合"));
                    };
                    let name: String = chars[i + 1..i + end].iter().collect();
                    match name.as_str() {
                        "url" => {
                            has_url = true;
                            current.push(ArgPart::Var("url".into()));
                        }
                        "title" => current.push(ArgPart::Var("title".into())),
                        _ => return Err(IpcError::new(codes::PLAYER_TEMPLATE_INVALID, format!("不支持的模板变量 {{{}}}", name))),
                    }
                    has_token = true;
                    i += end + 1;
                    continue;
                }
                if chars[i] == '}' {
                    return Err(IpcError::new(codes::PLAYER_TEMPLATE_INVALID, "参数模板中的 } 未配对"));
                }
                lit.push(chars[i]);
                has_token = true;
                i += 1;
            }
            if !closed {
                return Err(IpcError::new(codes::PLAYER_TEMPLATE_INVALID, "参数模板中的引号未闭合"));
            }
            continue;
        }
        if c == '{' {
            push_lit(&mut current, &mut lit);
            let Some(end) = chars[i..].iter().position(|x| *x == '}') else {
                return Err(IpcError::new(codes::PLAYER_TEMPLATE_INVALID, "参数模板中的 { 未闭合"));
            };
            let name: String = chars[i + 1..i + end].iter().collect();
            match name.as_str() {
                "url" => {
                    has_url = true;
                    current.push(ArgPart::Var("url".into()));
                }
                "title" => current.push(ArgPart::Var("title".into())),
                _ => return Err(IpcError::new(codes::PLAYER_TEMPLATE_INVALID, format!("不支持的模板变量 {{{}}}", name))),
            }
            has_token = true;
            i += end + 1;
            continue;
        }
        if c == '}' {
            return Err(IpcError::new(codes::PLAYER_TEMPLATE_INVALID, "参数模板中的 } 未配对"));
        }
        lit.push(c);
        has_token = true;
        i += 1;
    }
    push_lit(&mut current, &mut lit);
    if !current.is_empty() {
        args.push(current);
    }
    let _ = has_token;
    if args.is_empty() || !has_url {
        return Err(IpcError::new(codes::PLAYER_TEMPLATE_INVALID, "参数模板必须包含 {url} 变量"));
    }
    Ok(args)
}

fn render_args(parsed: &[Vec<ArgPart>], url: &str, title: &str) -> Vec<String> {
    parsed
        .iter()
        .map(|parts| {
            let mut s = String::new();
            for p in parts {
                match p {
                    ArgPart::Lit(l) => s.push_str(l),
                    ArgPart::Var(v) if v == "url" => s.push_str(url),
                    ArgPart::Var(_) => s.push_str(title),
                }
            }
            s
        })
        .collect()
}

fn clean_title(title: &str) -> String {
    title.chars().filter(|c| !c.is_control()).take(200).collect::<String>()
}

pub fn upsert_profile(core: &AppCore, input: ExternalPlayerInput) -> AppResult<ExternalPlayerProfile> {
    let name = input.name.trim().to_string();
    if name.is_empty() || name.chars().count() > 60 {
        return Err(IpcError::new(codes::INVALID_PARAM, "播放器名称不能为空且不超过 60 个字符"));
    }
    validate_template(&input.args_template)?;
    let path = input.executable_path.trim().to_string();
    let conn = core.db.lock().unwrap();
    if let Some(id) = input.id {
        let Some(existing) = get_profile(&conn, id) else {
            return Err(IpcError::new(codes::NOT_FOUND, "播放器配置不存在"));
        };
        let is_system = existing.preset_key.as_deref() == Some("system");
        if path.is_empty() && !is_system {
            let resolved = existing
                .preset_key
                .as_deref()
                .and_then(resolve_preset_path)
                .unwrap_or_default();
            if resolved.is_empty() {
                return Err(IpcError::new(codes::PLAYER_PATH_INVALID, "未检测到可执行文件，请填写播放器路径"));
            }
        }
        if !path.is_empty() && !Path::new(&path).is_file() {
            return Err(IpcError::new(codes::PLAYER_PATH_INVALID, format!("播放器路径无效或不存在：{}", path)));
        }
        conn.execute(
            "UPDATE external_player_profile SET name = ?1, executable_path = ?2, args_template = ?3 WHERE id = ?4",
            params![name, path, input.args_template.trim(), id],
        )
        .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        get_profile(&conn, id).ok_or_else(|| IpcError::new(codes::DB_ERROR, "读取播放器配置失败"))
    } else {
        if path.is_empty() {
            return Err(IpcError::new(codes::PLAYER_PATH_INVALID, "请填写播放器可执行文件路径"));
        }
        if !Path::new(&path).is_file() {
            return Err(IpcError::new(codes::PLAYER_PATH_INVALID, format!("播放器路径无效或不存在：{}", path)));
        }
        let next_order: i64 = conn.query_row("SELECT COALESCE(MAX(sort_order), 0) + 1 FROM external_player_profile", [], |r| r.get(0)).unwrap_or(1);
        conn.execute(
            "INSERT INTO external_player_profile (preset_key, name, executable_path, args_template, enabled, is_builtin, sort_order) VALUES (NULL, ?1, ?2, ?3, 1, 0, ?4)",
            params![name, path, input.args_template.trim(), next_order],
        )
        .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let id = conn.last_insert_rowid();
        get_profile(&conn, id).ok_or_else(|| IpcError::new(codes::DB_ERROR, "读取播放器配置失败"))
    }
}

pub fn delete_profile(core: &AppCore, id: i64) -> AppResult<()> {
    let conn = core.db.lock().unwrap();
    let Some(existing) = get_profile(&conn, id) else {
        return Err(IpcError::new(codes::NOT_FOUND, "播放器配置不存在"));
    };
    if existing.is_builtin {
        conn.execute("UPDATE external_player_profile SET enabled = 0 WHERE id = ?1", params![id])
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
    } else {
        conn.execute("DELETE FROM external_player_profile WHERE id = ?1", params![id])
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
    }
    Ok(())
}

fn headers_from_value(v: &Option<Value>) -> Vec<(String, String)> {
    let mut out = Vec::new();
    if let Some(Value::Object(map)) = v {
        for (k, val) in map {
            let s = json_str(val);
            if !s.is_empty() {
                out.push((k.clone(), s));
            }
        }
    } else if let Some(Value::String(s)) = v {
        if let Ok(Value::Object(map)) = serde_json::from_str::<Value>(s) {
            for (k, val) in map {
                let s = json_str(&val);
                if !s.is_empty() {
                    out.push((k, s));
                }
            }
        }
    }
    out
}

pub fn headers_value_to_vec(headers: &Option<Value>) -> Vec<(String, String)> {
    headers_from_value(headers)
}

async fn launch_external_inner(core: &Arc<AppCore>, input: ExternalLaunchInput) -> AppResult<ExternalLaunchResult> {
    let raw_url = input.url.trim().to_string();
    if raw_url.is_empty() {
        return Err(IpcError::new(codes::INVALID_PARAM, "缺少播放地址"));
    }
    // Choose profile.
    let profile = {
        let conn = core.db.lock().unwrap();
        match input.profile_id {
            Some(pid) => {
                let p = get_profile(&conn, pid).ok_or_else(|| IpcError::new(codes::NOT_FOUND, "播放器配置不存在"))?;
                if !p.enabled {
                    return Err(IpcError::new(codes::PLAYER_LAUNCH_DENIED, format!("播放器已禁用：{}", p.name)));
                }
                p
            }
            None => {
                let profiles = list_profiles(&conn);
                profiles
                    .into_iter()
                    .find(|p| p.enabled && p.detected)
                    .ok_or_else(|| IpcError::new(codes::PLAYER_PATH_INVALID, "未检测到可用的外部播放器，请先在设置中配置路径"))?
            }
        }
    };
    let profile_name = profile.name.clone();
    let is_system = profile.preset_key.as_deref() == Some("system");

    // Decide the URL handed to the external player.
    let headers = headers_from_value(&input.headers);
    let ua = if input.ua.trim().is_empty() { net::default_ua(core).await } else { input.ua.trim().to_string() };
    let proxy_url = if let Some(p) = input.proxy_url.clone().filter(|s| !s.trim().is_empty()) {
        Some(p)
    } else if !headers.is_empty() || !input.ua.trim().is_empty() {
        let opened = proxy::open_proxy_session(core, &raw_url, headers, ua, false, 6 * 3600, true, false).await?;
        Some(opened.proxy_url)
    } else {
        net::authorize_url(core, &raw_url, Zone::MediaPlayback).await?;
        None
    };
    let target_url = proxy_url.clone().unwrap_or(raw_url.clone());

    let fail = |core: &Arc<AppCore>, code: u32, reason: String| -> IpcError {
        core.emit(
            "external-player:failed",
            json!({ "profile_name": profile_name, "error_code": code, "reason": reason }),
        );
        IpcError::with_meta(code, reason, json!({ "profile_name": profile_name }))
    };

    if is_system {
        #[cfg(target_os = "windows")]
        {
            use std::os::windows::process::CommandExt;
            let res = Command::new("cmd")
                .args(["/C", "start", "", "/B", target_url.as_str()])
                .creation_flags(0x08000000)
                .spawn();
            match res {
                Ok(_) => {}
                Err(e) => {
                    let reason = format!("系统拒绝拉起默认播放器：{}", e);
                    return Err(fail(core, codes::PLAYER_LAUNCH_DENIED, reason));
                }
            }
        }
        #[cfg(not(target_os = "windows"))]
        {
            let res = Command::new("xdg-open").arg(&target_url).spawn();
            if let Err(e) = res {
                let reason = format!("系统拒绝拉起默认播放器：{}", e);
                return Err(fail(core, codes::PLAYER_LAUNCH_DENIED, reason));
            }
        }
        return Ok(ExternalLaunchResult { launched: true, profile_name, proxy_url });
    }

    let exe = profile.resolved_path.trim().to_string();
    if exe.is_empty() || !Path::new(&exe).is_file() {
        let reason = format!("播放器路径无效或不存在：{}", if exe.is_empty() { profile.name.clone() } else { exe });
        return Err(fail(core, codes::PLAYER_PATH_INVALID, reason));
    }
    let parsed = validate_template(&profile.args_template).map_err(|e| {
        core.emit("external-player:failed", json!({ "profile_name": profile_name, "error_code": e.code, "reason": e.message }));
        e
    })?;
    let args = render_args(&parsed, &target_url, &clean_title(&input.title));
    #[cfg(target_os = "windows")]
    let spawned = {
        use std::os::windows::process::CommandExt;
        Command::new(&exe)
            .args(&args)
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .creation_flags(0x00000008) // DETACHED_PROCESS: no console flash
            .spawn()
    };
    #[cfg(not(target_os = "windows"))]
    let spawned = Command::new(&exe).args(&args).spawn();
    match spawned {
        Ok(_child) => Ok(ExternalLaunchResult { launched: true, profile_name, proxy_url }),
        Err(e) => {
            let reason = format!("系统拒绝拉起 {}：{}", profile_name, e);
            Err(fail(core, codes::PLAYER_LAUNCH_DENIED, reason))
        }
    }
}

pub async fn launch_external(core: &Arc<AppCore>, input: ExternalLaunchInput) -> AppResult<ExternalLaunchResult> {
    launch_external_inner(core, input).await
}
