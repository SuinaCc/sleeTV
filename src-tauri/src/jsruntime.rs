//! JS Spider (drpy2) runtime.
//!
//! TVBox `type=3` sites whose `api` ends in `.js` (e.g. `drpy2.min.js`) execute a
//! JS rule (`ext` = rule URL or inline script). SleeTV runs them in a Node.js
//! sidecar (`js_runtime/host.cjs` + bundled drpy2 engine), one short-lived process
//! per call, and maps the TVBox JSON back into sleeTV models.

use crate::adapters::SiteCtx;
use crate::core::AppCore;
use crate::error::{codes, AppResult, IpcError};
use crate::model::*;
use crate::spider::{self, PlayerOutcome};
use crate::util::*;
use serde_json::{json, Value};
use std::io::Write;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::sync::Arc;
use std::time::Duration;

const HOST_CJS: &str = include_str!("../../js-runtime/host.cjs");
const FETCH_HELPER_CJS: &str = include_str!("../../js-runtime/fetch_helper.cjs");
const DRPY_BUNDLE_CJS: &[u8] = include_bytes!("../../js-runtime/drpy.bundle.cjs");
const CHEERIO_JS: &[u8] = include_bytes!("../../js-runtime/vendor/cheerio.min.js");
const CRYPTO_JS: &[u8] = include_bytes!("../../js-runtime/vendor/crypto-js.js");

fn runtime_dir(core: &Arc<AppCore>) -> PathBuf {
    core.dir.join("js_runtime")
}

fn ensure_runtime_files(core: &Arc<AppCore>) -> AppResult<PathBuf> {
    let dir = runtime_dir(core);
    std::fs::create_dir_all(&dir).map_err(|e| IpcError::new(codes::CACHE_ERROR, format!("无法创建 JS 运行时目录：{}", e)))?;
    let marker = format!(
        "{}:{}:{}:{}:{}",
        HOST_CJS.len(),
        DRPY_BUNDLE_CJS.len(),
        FETCH_HELPER_CJS.len(),
        CHEERIO_JS.len(),
        CRYPTO_JS.len()
    );
    let marker_path = dir.join("runtime.ver");
    let current = std::fs::read_to_string(&marker_path).unwrap_or_default();
    if current.trim() != marker {
        let vendor = dir.join("vendor");
        std::fs::create_dir_all(&vendor).map_err(|e| IpcError::new(codes::CACHE_ERROR, format!("无法创建 JS 运行时 vendor 目录：{}", e)))?;
        std::fs::write(dir.join("host.cjs"), HOST_CJS).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
        std::fs::write(dir.join("fetch_helper.cjs"), FETCH_HELPER_CJS).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
        std::fs::write(dir.join("drpy.bundle.cjs"), DRPY_BUNDLE_CJS).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
        std::fs::write(vendor.join("cheerio.min.js"), CHEERIO_JS).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
        std::fs::write(vendor.join("crypto-js.js"), CRYPTO_JS).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
        let _ = std::fs::write(&marker_path, &marker);
    }
    Ok(dir)
}

fn node_candidates(core: &Arc<AppCore>) -> Vec<String> {
    let mut out = Vec::new();
    {
        let conn = core.db.lock().unwrap();
        let configured = crate::db::get_setting_str(&conn, "js_node_path", "");
        if !configured.trim().is_empty() {
            out.push(configured.trim().to_string());
        }
    }
    if let Ok(v) = std::env::var("SLEETV_NODE") {
        if !v.trim().is_empty() {
            out.push(v.trim().to_string());
        }
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(p) = exe.parent() {
            out.push(p.join("node.exe").to_string_lossy().to_string());
            out.push(p.join("node").join("node.exe").to_string_lossy().to_string());
        }
    }
    out.push(core.dir.join("js_runtime").join("node.exe").to_string_lossy().to_string());
    out.push("D:\\Apps\\node\\node.exe".into());
    out.push("C:\\Program Files\\nodejs\\node.exe".into());
    out.push("C:\\Program Files (x86)\\nodejs\\node.exe".into());
    out.push("node".into());
    out
}

/// Build a command that never flashes a console window on Windows.
fn hidden_command(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    cmd
}

pub fn detect_node(core: &Arc<AppCore>) -> Option<String> {
    for c in node_candidates(core) {
        if c == "node" {
            if let Ok(o) = hidden_command("node").arg("-v").output() {
                if o.status.success() {
                    return Some(c);
                }
            }
        } else if std::path::Path::new(&c).is_file() {
            return Some(c);
        }
    }
    None
}

pub fn node_version(core: &Arc<AppCore>) -> Option<String> {
    let node = detect_node(core)?;
    let o = hidden_command(&node).arg("-v").output().ok()?;
    if o.status.success() {
        Some(String::from_utf8_lossy(&o.stdout).trim().to_string())
    } else {
        None
    }
}

fn node_missing_err() -> IpcError {
    IpcError::new(
        codes::SITE_UNAVAILABLE,
        "JS Spider 运行时需要 Node.js 18+：未找到 node.exe（可安装 Node.js，或把 node.exe 放到程序目录/数据目录，或在设置 js_node_path 指定路径）",
    )
}

fn cache_dir(core: &Arc<AppCore>) -> PathBuf {
    core.dir.join("js_runtime").join("rules")
}

async fn rule_file(core: &Arc<AppCore>, ctx: &SiteCtx) -> AppResult<PathBuf> {
    let ext = ctx.ext.trim().to_string();
    if ext.is_empty() {
        return Err(IpcError::new(codes::SITE_UNAVAILABLE, "JS 蜘蛛站点缺少 ext 规则地址"));
    }
    let dir = cache_dir(core);
    std::fs::create_dir_all(&dir).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
    let lower = ext.to_ascii_lowercase();
    if lower.starts_with("http://") || lower.starts_with("https://") {
        let key = spider::md5_hex(ext.as_bytes());
        let path = dir.join(format!("rule_{}.js", key));
        if path.is_file() && std::fs::metadata(&path).map(|m| m.len() > 0).unwrap_or(false) {
            return Ok(path);
        }
        let ua = crate::net::default_ua(core).await;
        let fetched = crate::net::fetch_bytes(
            core,
            &ext,
            crate::net::Zone::ConfigMetadata,
            &[],
            &ua,
            Duration::from_secs(30),
            8 * 1024 * 1024,
            true,
            None,
        )
        .await
        .map_err(|e| IpcError::new(codes::NETWORK_ERROR, format!("下载 JS 蜘蛛规则失败：{}", e.message)))?;
        let text = fetched.text();
        if text.trim().is_empty() {
            return Err(IpcError::new(codes::PARSE_ERROR, "下载到的 JS 蜘蛛规则为空"));
        }
        std::fs::write(&path, text.as_bytes()).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
        Ok(path)
    } else if lower.starts_with("file://") {
        Ok(PathBuf::from(ext.trim_start_matches("file://")))
    } else {
        // Inline rule script.
        let path = dir.join(format!("inline_{}.js", spider::md5_hex(ext.as_bytes())));
        if !path.is_file() {
            std::fs::write(&path, ext.as_bytes()).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
        }
        Ok(path)
    }
}

async fn call_js(core: &Arc<AppCore>, ctx: &SiteCtx, method: &str, args: Value, timeout: Duration) -> AppResult<String> {
    let node = detect_node(core).ok_or_else(node_missing_err)?;
    let dir = ensure_runtime_files(core)?;
    let rule = rule_file(core, ctx).await?;
    let data_dir = core.dir.join("js_runtime").join("data");
    let _ = std::fs::create_dir_all(&data_dir);
    let req = json!({
        "method": method,
        "ruleFile": rule.to_string_lossy(),
        "dataDir": data_dir.to_string_lossy(),
        "siteKey": ctx.site_key,
        "args": args,
    });
    let req_json = serde_json::to_string(&req).map_err(|e| IpcError::new(codes::BAD_REQUEST, e.to_string()))?;
    let host = dir.join("host.cjs");
    let _permit = core
        .node_sem
        .acquire()
        .await
        .map_err(|_| IpcError::new(codes::UPSTREAM_ERROR, "JS 运行时队列不可用"))?;
    let fut = tokio::task::spawn_blocking(move || run_node(&node, &host, &req_json));
    let out = match tokio::time::timeout(timeout, fut).await {
        Ok(Ok(r)) => r,
        Ok(Err(e)) => return Err(IpcError::new(codes::UPSTREAM_ERROR, format!("JS 运行时任务失败：{}", e))),
        Err(_) => return Err(IpcError::new(codes::TIMEOUT, "JS Spider 执行超时")),
    };
    let text = out.map_err(|e| IpcError::new(codes::UPSTREAM_ERROR, format!("JS Spider 执行失败：{}", truncate(&e, 400))))?;
    let v: Value = serde_json::from_str(text.trim()).map_err(|e| {
        IpcError::new(codes::PARSE_ERROR, format!("JS 运行时返回非 JSON：{}（{}）", e, truncate(text.trim(), 160)))
    })?;
    if v.get("ok").and_then(|x| x.as_bool()).unwrap_or(false) {
        let data = v.get("data").cloned().unwrap_or(Value::Null);
        Ok(match data {
            Value::String(s) => s,
            Value::Null => String::new(),
            other => other.to_string(),
        })
    } else {
        let err = v.get("error").cloned().unwrap_or(Value::Null);
        let kind = err.get("kind").and_then(|x| x.as_str()).unwrap_or("runtime_error");
        let msg = err.get("message").and_then(|x| x.as_str()).unwrap_or("JS 蜘蛛执行失败");
        Err(IpcError::new(
            codes::UPSTREAM_ERROR,
            format!("JS Spider 执行失败[{}]：{}", kind, truncate(msg, 300)),
        ))
    }
}

fn run_node(node: &str, host: &std::path::Path, req_json: &str) -> Result<String, String> {
    let mut cmd = hidden_command(node);
    cmd.arg(host)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    let mut child = cmd.spawn().map_err(|e| format!("无法启动 node：{}", e))?;
    if let Some(mut stdin) = child.stdin.take() {
        let _ = stdin.write_all(req_json.as_bytes());
    }
    let out = child.wait_with_output().map_err(|e| format!("等待 node 失败：{}", e))?;
    let stdout = String::from_utf8_lossy(&out.stdout).to_string();
    if stdout.trim().is_empty() {
        let err = String::from_utf8_lossy(&out.stderr);
        return Err(format!("node 没有返回结果（退出码 {:?}）：{}", out.status.code(), truncate(err.trim(), 300)));
    }
    Ok(stdout)
}

// ---------------------------------------------------------------------------
// Public model-mapped API
// ---------------------------------------------------------------------------

pub async fn probe(core: &Arc<AppCore>, ctx: &SiteCtx) -> AppResult<(usize, Option<String>)> {
    let raw = call_js(core, ctx, "homeContent", json!([true]), Duration::from_secs(45)).await?;
    let (cats, _) = spider::parse_home(&raw)?;
    let node = detect_node(core).map(|n| format!("node {}", node_version(core).unwrap_or_default())).unwrap_or_default();
    Ok((cats.len(), Some(format!("drpy2 JS 运行时（{}）", node.trim()))))
}

pub async fn categories(core: &Arc<AppCore>, ctx: &SiteCtx) -> AppResult<Vec<Category>> {
    let raw = call_js(core, ctx, "homeContent", json!([true]), Duration::from_secs(45)).await?;
    let (cats, _) = spider::parse_home(&raw)?;
    Ok(cats)
}

pub async fn list(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    tid: &str,
    page: u32,
    page_size: u32,
) -> AppResult<(Vec<MediaItem>, u32, u64, bool)> {
    let raw = call_js(core, ctx, "categoryContent", json!([tid, page.to_string(), true, {}]), Duration::from_secs(45)).await?;
    let l = spider::parse_list(&raw, ctx)?;
    let n = l.items.len() as u32;
    let pc = l.page_count.unwrap_or(if n >= page_size { page + 1 } else { page });
    let has_more = l.page_count.map(|p| page < p).unwrap_or(n >= page_size);
    Ok((l.items, pc, l.total, has_more))
}

pub async fn search(core: &Arc<AppCore>, ctx: &SiteCtx, keyword: &str, page: u32) -> AppResult<Vec<MediaItem>> {
    let raw = call_js(core, ctx, "searchContent", json!([keyword, false, page.to_string()]), Duration::from_secs(14)).await?;
    let l = spider::parse_list(&raw, ctx)?;
    Ok(l.items.into_iter().filter(|i| !i.title.trim().is_empty() && i.key.trim() != "@@@@").collect())
}

pub async fn detail(core: &Arc<AppCore>, ctx: &SiteCtx, key: &str, title: &str) -> AppResult<Detail> {
    let fallback = MediaItem {
        key: key.to_string(),
        site_id: ctx.site_id,
        site_key: ctx.site_key.clone(),
        site_name: ctx.site_name.clone(),
        source_id: ctx.source_id,
        source_name: ctx.source_name.clone(),
        title: if title.is_empty() { key.to_string() } else { title.to_string() },
        ..Default::default()
    };
    let raw = call_js(core, ctx, "detailContent", json!([[key]]), Duration::from_secs(45)).await?;
    spider::parse_detail(&raw, ctx, &fallback)
}

pub async fn player(core: &Arc<AppCore>, ctx: &SiteCtx, flag: &str, id: &str) -> AppResult<PlayerOutcome> {
    let raw = call_js(core, ctx, "playerContent", json!([flag, id, []]), Duration::from_secs(60)).await?;
    if raw.starts_with("http://") || raw.starts_with("https://") {
        return Ok(PlayerOutcome {
            url: raw.trim().to_string(),
            headers: Vec::new(),
            parse: 0,
            raw_json: json!({ "url": raw.trim() }),
        });
    }
    spider::unwrap_player_result(&raw)
}
