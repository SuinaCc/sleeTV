use crate::error::{codes, AppResult, IpcError};
use crate::model::*;
use crate::util::*;
use base64::Engine as _;
use serde_json::{json, Value};
use std::collections::HashMap;

#[derive(Debug, Clone, Default)]
pub struct ParsedSite {
    pub key: String,
    pub name: String,
    pub api_url: String,
    pub api_type: i64,
    pub ext: String,
    pub jar: String,
    pub spider: String,
    pub searchable: bool,
    pub filterable: bool,
    pub headers_json: String,
    pub android_only_fields_ignored: bool,
    pub available: bool,
    pub unavailable_reason: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub struct ParsedLiveDecl {
    pub name: String,
    pub url: String,
}

#[derive(Debug, Clone, Default)]
pub struct ParsedConfig {
    pub sites: Vec<ParsedSite>,
    pub failures: Vec<ParseFailure>,
    pub lives: Vec<ParsedLiveDecl>,
    pub raw: Value,
}

/// Strip `//` / `/* */` comments and trailing commas (TVBox-style JSONC) while
/// keeping line breaks intact so parser positions still map to the source.
fn strip_jsonc(input: &str) -> String {
    let b = input.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(b.len());
    let mut i = 0usize;
    let mut in_str = false;
    while i < b.len() {
        let c = b[i];
        if in_str {
            out.push(c);
            if c == b'\\' && i + 1 < b.len() {
                out.push(b[i + 1]);
                i += 2;
                continue;
            }
            if c == b'"' {
                in_str = false;
            }
            i += 1;
            continue;
        }
        if c == b'"' {
            in_str = true;
            out.push(c);
            i += 1;
            continue;
        }
        if c == b'/' && i + 1 < b.len() && b[i + 1] == b'/' {
            while i < b.len() && b[i] != b'\n' {
                i += 1;
            }
            continue;
        }
        if c == b'/' && i + 1 < b.len() && b[i + 1] == b'*' {
            i += 2;
            while i + 1 < b.len() && !(b[i] == b'*' && b[i + 1] == b'/') {
                if b[i] == b'\n' {
                    out.push(b'\n');
                }
                i += 1;
            }
            i = (i + 2).min(b.len());
            continue;
        }
        out.push(c);
        i += 1;
    }
    // Remove trailing commas before `}` / `]` (outside strings).
    let mut cleaned: Vec<u8> = Vec::with_capacity(out.len());
    let mut j = 0usize;
    let mut in_str2 = false;
    while j < out.len() {
        let c = out[j];
        if in_str2 {
            cleaned.push(c);
            if c == b'\\' && j + 1 < out.len() {
                cleaned.push(out[j + 1]);
                j += 2;
                continue;
            }
            if c == b'"' {
                in_str2 = false;
            }
            j += 1;
            continue;
        }
        if c == b'"' {
            in_str2 = true;
            cleaned.push(c);
            j += 1;
            continue;
        }
        if c == b',' {
            let mut k = j + 1;
            while k < out.len() && matches!(out[k], b' ' | b'\t' | b'\r' | b'\n') {
                k += 1;
            }
            if k < out.len() && (out[k] == b'}' || out[k] == b']') {
                cleaned.push(b' ');
                j += 1;
                continue;
            }
        }
        cleaned.push(c);
        j += 1;
    }
    String::from_utf8_lossy(&cleaned).into_owned()
}

fn is_b64_byte(c: u8) -> bool {
    c.is_ascii_alphanumeric() || c == b'+' || c == b'/' || c == b'='
}

/// TVBox / 影视仓 "图片配置": JSON is base64-encoded and appended after an image,
/// usually preceded by a short random junk prefix (`<jpeg>` + `xYz..**` + base64).
/// Scan base64-looking runs and try alignments until one decodes to `{` / `[`.
fn extract_embedded_base64_json(text: &str) -> Option<String> {
    let bytes = text.as_bytes();
    let mut i = 0usize;
    while i < bytes.len() {
        if !is_b64_byte(bytes[i]) {
            i += 1;
            continue;
        }
        let start = i;
        while i < bytes.len() && is_b64_byte(bytes[i]) {
            i += 1;
        }
        let run_len = i - start;
        if run_len < 48 {
            continue;
        }
        let max_offset = (run_len - 48).min(24);
        for offset in 0..=max_offset {
            let usable = ((run_len - offset) / 4) * 4;
            if usable < 48 {
                break;
            }
            let chunk = &text[start + offset..start + offset + usable];
            let Ok(decoded) = base64::engine::general_purpose::STANDARD.decode(chunk) else {
                continue;
            };
            let decoded = String::from_utf8_lossy(&decoded);
            let trimmed = decoded.trim_start_matches('\u{feff}').trim_start();
            if trimmed.starts_with('{') || trimmed.starts_with('[') {
                return Some(decoded.into_owned());
            }
        }
    }
    None
}

pub fn parse_json_with_location(text: &str) -> AppResult<Value> {
    let clean = text.trim_start_matches('\u{feff}').trim();
    if clean.is_empty() {
        return Err(IpcError::new(codes::BAD_REQUEST, "配置内容为空"));
    }
    if let Ok(v) = serde_json::from_str::<Value>(clean) {
        return Ok(v);
    }
    // JSONC (comments / trailing commas) — common in TVBox-style configs.
    let stripped = strip_jsonc(clean);
    let stripped_trim = stripped.trim();
    if let Ok(v) = serde_json::from_str::<Value>(stripped_trim) {
        return Ok(v);
    }
    // Image-embedded base64 JSON config.
    if let Some(decoded) = extract_embedded_base64_json(text) {
        let embedded = strip_jsonc(decoded.trim_start_matches('\u{feff}').trim());
        let mut it = serde_json::Deserializer::from_str(embedded.trim()).into_iter::<Value>();
        if let Some(Ok(v)) = it.next() {
            return Ok(v);
        }
    }
    let looks_like_json = stripped_trim.starts_with('{') || stripped_trim.starts_with('[');
    if !looks_like_json {
        return Err(IpcError::new(
            codes::BAD_REQUEST,
            "源返回的内容不是 JSON 配置（可能是网页、图片或加密内容），请确认填写的是声明式配置 JSON 地址",
        ));
    }
    match serde_json::from_str::<Value>(stripped_trim) {
        Ok(v) => Ok(v),
        Err(e) => Err(IpcError::new(
            codes::BAD_REQUEST,
            format!("JSON 语法错误（第 {} 行，第 {} 列）：{}", e.line(), e.column(), e),
        )),
    }
}

fn extract_headers(site: &Value) -> String {
    let mut map: HashMap<String, String> = HashMap::new();
    for field in ["header", "headers"] {
        if let Some(v) = site.get(field) {
            match v {
                Value::Object(obj) => {
                    for (k, val) in obj {
                        let s = json_str(val);
                        if !s.is_empty() {
                            map.insert(k.clone(), s);
                        }
                    }
                }
                Value::String(s) => {
                    if let Ok(Value::Object(obj)) = serde_json::from_str::<Value>(s) {
                        for (k, val) in obj {
                            let s = json_str(&val);
                            if !s.is_empty() {
                                map.insert(k, s);
                            }
                        }
                    }
                }
                _ => {}
            }
        }
    }
    if map.is_empty() {
        "{}".to_string()
    } else {
        serde_json::to_string(&map).unwrap_or_else(|_| "{}".to_string())
    }
}

/// TVBox `ext` may be a string, object, array or scalar. Spiders expect the string
/// form (objects/arrays as JSON), mirroring what TVBox passes to `Spider.init(ctx, ext)`.
pub fn ext_to_string(v: Option<&Value>) -> String {
    match v {
        None | Some(Value::Null) => String::new(),
        Some(Value::String(s)) => s.clone(),
        Some(other) => serde_json::to_string(other).unwrap_or_default(),
    }
}

pub fn parse_config(value: Value) -> ParsedConfig {
    let mut out = ParsedConfig { raw: value.clone(), ..Default::default() };

    // --- sites ---
    let sites_val = value.get("sites").and_then(|v| v.as_array()).cloned().unwrap_or_default();
    let live_val = value.get("lives").and_then(|v| v.as_array()).cloned().unwrap_or_default();
    let mut used_keys: HashMap<String, usize> = HashMap::new();

    for (idx, site) in sites_val.iter().enumerate() {
        let Some(obj) = site.as_object() else {
            out.failures.push(ParseFailure {
                index: idx,
                key: String::new(),
                name: String::new(),
                field: format!("sites[{idx}]"),
                message: "站点定义必须为 JSON 对象".into(),
            });
            continue;
        };
        let _ = obj;
        let name_raw = value_field_str(site, &["name", "title"]);
        let key_raw = value_field_str(site, &["key", "id"]);
        let api = value_field_str(site, &["api"]);
        let ext = ext_to_string(site.get("ext"));
        let jar = value_field_str(site, &["jar"]);
        let spider = value_field_str(site, &["spider"]);
        let type_num = site.get("type").and_then(json_i64).unwrap_or(3);

        let name = if name_raw.is_empty() { format!("站点 {}", idx + 1) } else { name_raw };
        let base_key = if key_raw.is_empty() { format!("site_{idx}") } else { sanitize_filename(&key_raw) };
        let count = used_keys.entry(base_key.clone()).or_insert(0);
        *count += 1;
        let key = if *count > 1 { format!("{}_{}", base_key, count) } else { base_key };

        // Missing api is only a failure when it is not a Spider-declared site.
        let is_spider_api = api.starts_with("csp_") || api.starts_with("spider_") || !spider.is_empty() || !jar.is_empty();
        if api.is_empty() && ext.is_empty() && !is_spider_api {
            out.failures.push(ParseFailure {
                index: idx,
                key: key.clone(),
                name: name.clone(),
                field: format!("sites[{idx}].api"),
                message: "缺少 api 字段".into(),
            });
            continue;
        }

        let mut android_only = false;
        let mut available = true;
        let mut reason: Option<String> = None;

        let api_is_http = api.starts_with("http://") || api.starts_with("https://");
        let api_is_spider = api.starts_with("csp_") || api.starts_with("spider_");
        // TVBox / 影视仓 disguise JS/Python/JAR spiders as an `api` URL ending in
        // `.js` (e.g. drpy2.min.js); those are C-class plugins, never loaded here.
        let api_path = api.split(['?', '#']).next().unwrap_or("").trim().to_ascii_lowercase();
        let _api_is_plugin = api_path.ends_with(".js") || api_path.ends_with(".py") || api_path.ends_with(".jar");

        let is_js_spider = api_is_http && api_path.ends_with(".js");
        let is_py_or_jar = api_path.ends_with(".py")
            || api_path.ends_with(".jar")
            || jar.to_ascii_lowercase().ends_with(".jar")
            || jar.to_ascii_lowercase().ends_with(".py")
            || jar.to_ascii_lowercase().ends_with(".js");
        if api_is_spider || is_js_spider || !spider.is_empty() || !jar.is_empty() || (api.is_empty() && type_num != 1 && type_num != 3) {
            // CatVod Java Spider (csp_*/spider_*) and drpy JS spiders are executed by the
            // bundled runtimes (Android Spider Runtime / Node JS runtime). Availability is
            // verified at probe/request time, so the site stays enabled here.
            android_only = false;
            available = true;
            reason = None;
            if is_js_spider {
                android_only = false;
            }
        } else if is_py_or_jar {
            android_only = true;
            available = false;
            reason = Some("依赖 Python/JAR 插件（暂不支持）".into());
        } else if !api_is_http {
            available = false;
            reason = Some("API 地址不是有效的 HTTP(S) 地址".into());
        } else if type_num == 1 || type_num == 3 {
            // Standard Maccms API site, available.
        } else if type_num == 0 {
            // type 0 is usually a custom rule / spider driven site.
            available = false;
            android_only = true;
            reason = Some("type=0 自定义采集规则需要 Spider，暂不支持".into());
        } else {
            available = false;
            reason = Some(format!("不支持的站点类型 type={}", type_num));
        }

        let searchable = site
            .get("searchable")
            .map(|v| json_bool(v, true))
            .or_else(|| site.get("quickSearch").map(|v| json_bool(v, true)))
            .unwrap_or(true);
        let filterable = site.get("filterable").map(|v| json_bool(v, false)).unwrap_or(false);

        out.sites.push(ParsedSite {
            key,
            name,
            api_url: api,
            api_type: type_num,
            ext,
            jar,
            spider,
            searchable,
            filterable,
            headers_json: extract_headers(site),
            android_only_fields_ignored: android_only,
            available,
            unavailable_reason: reason,
        });
    }

    // --- lives ---
    for (idx, live) in live_val.iter().enumerate() {
        let url = value_field_str(live, &["url", "api"]);
        if url.starts_with("http://") || url.starts_with("https://") {
            let name = value_field_str(live, &["name", "title"]);
            out.lives.push(ParsedLiveDecl {
                name: if name.is_empty() { format!("直播源 {}", idx + 1) } else { name },
                url,
            });
        }
    }

    out
}

pub fn parse_site_headers(headers_json: &str) -> Vec<(String, String)> {
    let mut out = Vec::new();
    if let Ok(Value::Object(map)) = serde_json::from_str::<Value>(headers_json) {
        for (k, v) in map {
            let key_lower = k.to_ascii_lowercase();
            if matches!(key_lower.as_str(), "host" | "content-length" | "connection" | "transfer-encoding") {
                continue;
            }
            let s = json_str(&v);
            if !s.is_empty() {
                out.push((k, s));
            }
        }
    }
    out
}

// ---------------------------------------------------------------------------
// Maccms V10 adapters
// ---------------------------------------------------------------------------

fn map_item(raw: &Value, site: &SiteCtx) -> Option<MediaItem> {
    let key = value_field_str(raw, &["vod_id", "id", "vod_key"]);
    if key.is_empty() {
        return None;
    }
    let title = {
        let t = value_field_str(raw, &["vod_name", "vod_title", "title", "vod_en"]);
        if t.is_empty() { "未命名".to_string() } else { t }
    };
    let cover_raw = clean_pic_url(&value_field_str(raw, &["vod_pic", "vod_pic_thumb", "cover", "pic"]));
    let backdrop_raw = clean_pic_url(&value_field_str(raw, &["vod_pic_slide", "vod_pic_thumb", "vod_pic"]));
    let tag = value_field_str(raw, &["vod_tag"]).to_ascii_lowercase();
    let is_folder = tag == "folder" || tag == "cover";
    let cover_url = if cover_raw.starts_with("http") { cover_raw.clone() } else { resolve_url(&site.api_url, &cover_raw) };
    let backdrop_url = if backdrop_raw.starts_with("http") { backdrop_raw } else { resolve_url(&site.api_url, &backdrop_raw) };
    let description = html_to_text(&value_field_str(raw, &["vod_content", "vod_blurb", "description", "vod_des"]));
    Some(MediaItem {
        key,
        site_id: site.site_id,
        site_key: site.site_key.clone(),
        site_name: site.site_name.clone(),
        source_id: site.source_id,
        source_name: site.source_name.clone(),
        title,
        year: value_field_str(raw, &["vod_year", "year"]),
        cover_url,
        backdrop_url,
        category: value_field_str(raw, &["type_name", "vod_class", "category"]),
        category_id: value_field_str(raw, &["type_id", "category_id"]),
        remarks: value_field_str(raw, &["vod_remarks", "remarks", "note"]),
        area: value_field_str(raw, &["vod_area", "area"]),
        lang: value_field_str(raw, &["vod_lang", "lang"]),
        actor: value_field_str(raw, &["vod_actor", "actor"]),
        director: value_field_str(raw, &["vod_director", "director"]),
        description,
        alt_sources: Vec::new(),
        is_folder,
    })
}

/// TVBox image URLs may carry header hints after the URL:
/// `http://x/a.jpg@Referer=https://...@User-Agent=...` or `@Headers=<urlencoded json>`.
/// Strip those hints so image loaders receive a plain URL.
pub fn clean_pic_url(raw: &str) -> String {
    let u = raw.trim();
    if u.is_empty() {
        return String::new();
    }
    for marker in ["@Referer=", "@User-Agent=", "@Cookie=", "@Headers="] {
        if let Some(pos) = u.find(marker) {
            return u[..pos].trim().to_string();
        }
    }
    u.to_string()
}

#[derive(Debug, Clone, Default)]
pub struct SiteCtx {
    pub site_id: i64,
    pub site_key: String,
    pub site_name: String,
    pub api_url: String,
    pub source_id: i64,
    pub source_name: String,
    pub headers_json: String,
    pub tls_risk_acknowledged: bool,
    pub api_type: i64,
    /// Per-site `ext` (string form; objects/arrays are serialized as compact JSON).
    pub ext: String,
    /// Per-site `jar` declaration (TVBox jar;md5;hash form).
    pub jar: String,
    /// Per-site `spider` declaration.
    pub spider: String,
    /// Top-level `spider` declaration of the config source.
    pub source_spider: String,
}

impl SiteCtx {
    /// The plugin declaration that applies to this site: site spider > site jar > config spider.
    pub fn plugin_spec(&self) -> String {
        if !self.spider.trim().is_empty() {
            self.spider.trim().to_string()
        } else if !self.jar.trim().is_empty() {
            self.jar.trim().to_string()
        } else {
            self.source_spider.trim().to_string()
        }
    }
}

fn check_maccms_code(data: &Value) -> AppResult<()> {
    if let Some(code) = data.get("code") {
        let ok = match code {
            Value::Number(n) => n.as_i64() == Some(1),
            Value::String(s) => s.trim() == "1",
            Value::Bool(b) => *b,
            _ => false,
        };
        if !ok {
            let msg = value_field_str(data, &["msg", "message"]);
            return Err(IpcError::new(
                codes::PARSE_ERROR,
                format!("站点返回异常：code={}{}", json_str(code), if msg.is_empty() { String::new() } else { format!("，{}", msg) }),
            ));
        }
    }
    Ok(())
}

pub fn parse_maccms_categories(data: &Value) -> AppResult<Vec<Category>> {
    check_maccms_code(data)?;
    let mut out = Vec::new();
    if let Some(class) = data.get("class").and_then(|v| v.as_array()) {
        for c in class {
            let id = value_field_str(c, &["type_id", "id"]);
            let name = value_field_str(c, &["type_name", "name"]);
            if id.is_empty() || name.is_empty() {
                continue;
            }
            out.push(Category { id, name, pid: value_field_str(c, &["type_pid", "pid"]) });
        }
    }
    Ok(out)
}

pub struct ListMeta {
    pub page: u32,
    pub page_count: u32,
    pub total: u64,
    pub limit: u32,
}

pub fn parse_maccms_list(data: &Value, site: &SiteCtx) -> AppResult<(Vec<MediaItem>, ListMeta)> {
    check_maccms_code(data)?;
    let list = data
        .get("list")
        .and_then(|v| v.as_array())
        .ok_or_else(|| IpcError::new(codes::PARSE_ERROR, "站点响应缺少 list 字段"))?;
    let items: Vec<MediaItem> = list.iter().filter_map(|v| map_item(v, site)).collect();
    let meta = ListMeta {
        page: data.get("page").and_then(json_i64).unwrap_or(1).max(1) as u32,
        page_count: data.get("pagecount").and_then(json_i64).unwrap_or(0).max(0) as u32,
        total: data.get("total").and_then(json_i64).unwrap_or(0).max(0) as u64,
        limit: data.get("limit").and_then(json_i64).unwrap_or(0).max(0) as u32,
    };
    Ok((items, meta))
}

pub fn parse_maccms_detail(data: &Value, site: &SiteCtx, fallback: &MediaItem) -> AppResult<Detail> {
    check_maccms_code(data)?;
    let list = data
        .get("list")
        .and_then(|v| v.as_array())
        .ok_or_else(|| IpcError::new(codes::PARSE_ERROR, "详情响应缺少 list 字段"))?;
    let raw = list.first().ok_or_else(|| IpcError::new(codes::NOT_FOUND, "未找到影片详情"))?;
    let mut item = map_item(raw, site).unwrap_or_else(|| fallback.clone());
    // Keep richer values from the list entry when the detail response is sparse.
    if item.title == "未命名" {
        item.title = fallback.title.clone();
    }
    if item.cover_url.is_empty() || item.cover_url == site.api_url {
        item.cover_url = fallback.cover_url.clone();
    }
    if item.backdrop_url.is_empty() {
        item.backdrop_url = fallback.backdrop_url.clone();
    }
    if item.year.is_empty() {
        item.year = fallback.year.clone();
    }
    if item.category.is_empty() {
        item.category = fallback.category.clone();
    }
    if item.remarks.is_empty() {
        item.remarks = fallback.remarks.clone();
    }
    let description = {
        let d = html_to_text(&value_field_str(raw, &["vod_content", "vod_blurb", "description"]));
        if d.is_empty() { fallback.description.clone() } else { d }
    };

    let from_raw = raw.get("vod_play_from").map(json_str).unwrap_or_default();
    let url_raw = raw.get("vod_play_url").map(json_str).unwrap_or_default();
    let lines_src: Vec<&str> = if url_raw.contains("$$$") {
        url_raw.split("$$$").collect()
    } else {
        vec![url_raw.as_str()]
    };
    let from: Vec<&str> = if from_raw.contains("$$$") { from_raw.split("$$$").collect() } else { vec![from_raw.as_str()] };

    let mut lines: Vec<PlayLine> = Vec::new();
    for (i, line_raw) in lines_src.iter().enumerate() {
        let name = from.get(i).map(|s| s.trim()).filter(|s| !s.is_empty()).map(|s| s.to_string()).unwrap_or_else(|| format!("线路 {}", i + 1));
        let mut episodes: Vec<Episode> = Vec::new();
        for ep in line_raw.split('#') {
            let ep = ep.trim();
            if ep.is_empty() {
                continue;
            }
            if let Some((ep_name, ep_url)) = ep.split_once('$') {
                let ep_name = ep_name.trim();
                let ep_url = ep_url.trim();
                if !ep_url.is_empty() {
                    episodes.push(Episode {
                        name: if ep_name.is_empty() { format!("第 {} 集", episodes.len() + 1) } else { ep_name.to_string() },
                        url: ep_url.to_string(),
                    });
                }
            } else if ep.starts_with("http") {
                episodes.push(Episode { name: format!("第 {} 集", episodes.len() + 1), url: ep.to_string() });
            }
        }
        if !episodes.is_empty() {
            lines.push(PlayLine { name, episodes });
        }
    }

    Ok(Detail { item, description, lines })
}

// ---------------------------------------------------------------------------
// Live playlist adapters (m3u / m3u8 / txt)
// ---------------------------------------------------------------------------

fn parse_attrs(s: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    let chars: Vec<char> = s.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        while i < chars.len() && (chars[i] == ' ' || chars[i] == ',') {
            i += 1;
        }
        let start = i;
        while i < chars.len() && chars[i] != '=' && chars[i] != ' ' && chars[i] != ',' {
            i += 1;
        }
        if i >= chars.len() || chars[i] != '=' {
            continue;
        }
        let key: String = chars[start..i].iter().collect::<String>().trim().to_ascii_lowercase();
        i += 1;
        let mut val = String::new();
        if i < chars.len() && chars[i] == '"' {
            i += 1;
            while i < chars.len() && chars[i] != '"' {
                val.push(chars[i]);
                i += 1;
            }
            if i < chars.len() {
                i += 1;
            }
        } else {
            while i < chars.len() && chars[i] != ' ' && chars[i] != ',' {
                val.push(chars[i]);
                i += 1;
            }
        }
        if !key.is_empty() {
            map.insert(key, val.trim().to_string());
        }
    }
    map
}

fn valid_stream_url(u: &str) -> bool {
    let lower = u.to_ascii_lowercase();
    lower.starts_with("http://") || lower.starts_with("https://") || lower.starts_with("rtmp://") || lower.starts_with("rtmps://") || lower.starts_with("rtsp://") || lower.starts_with("udp://")
}

pub fn parse_live_playlist(text: &str) -> AppResult<(Vec<LiveChannelInput>, usize)> {
    let clean = text.trim_start_matches('\u{feff}');
    if clean.trim().is_empty() {
        return Err(IpcError::new(codes::PLAYLIST_INVALID, "直播源内容为空"));
    }
    let is_m3u = clean.trim_start().to_ascii_uppercase().starts_with("#EXTM3U") || clean.contains("#EXTINF:");
    let mut channels: Vec<LiveChannelInput> = Vec::new();
    let mut skipped = 0usize;

    if is_m3u {
        let mut pending: Option<LiveChannelInput> = None;
        let mut current_group = String::new();
        for raw_line in clean.lines() {
            let line = raw_line.trim();
            if line.is_empty() {
                continue;
            }
            if let Some(rest) = line.strip_prefix("#EXTINF:") {
                let attrs = parse_attrs(rest);
                let comma = rest.rfind(',').map(|i| &rest[i + 1..]).unwrap_or("").trim();
                let name = if comma.is_empty() { attrs.get("tvg-name").cloned().unwrap_or_default() } else { comma.to_string() };
                let group = attrs.get("group-title").cloned().filter(|g| !g.is_empty()).or_else(|| if current_group.is_empty() { None } else { Some(current_group.clone()) }).unwrap_or_else(|| "未分组".into());
                pending = Some(LiveChannelInput {
                    name: if name.is_empty() { "频道".into() } else { name },
                    group,
                    url: String::new(),
                    tvg_id: attrs.get("tvg-id").cloned().unwrap_or_default(),
                    logo: attrs.get("tvg-logo").cloned().unwrap_or_default(),
                });
            } else if let Some(rest) = line.strip_prefix("#EXTGRP:") {
                current_group = rest.trim().to_string();
                if let Some(p) = pending.as_mut() {
                    if p.group == "未分组" || p.group.is_empty() {
                        p.group = current_group.clone();
                    }
                }
            } else if line.starts_with('#') {
                continue;
            } else if let Some(mut ch) = pending.take() {
                if valid_stream_url(line) {
                    ch.url = line.to_string();
                    channels.push(ch);
                } else {
                    skipped += 1;
                }
            }
        }
        if let Some(p) = pending {
            if !p.url.is_empty() {
                channels.push(p);
            }
        }
    } else {
        let mut current_group = String::new();
        for raw_line in clean.lines() {
            let line = raw_line.trim();
            if line.is_empty() {
                continue;
            }
            if let Some((g, marker)) = line.rsplit_once(',') {
                if marker.trim().eq_ignore_ascii_case("#genre#") {
                    current_group = g.trim().trim_end_matches(',').to_string();
                    continue;
                }
            }
            if line.starts_with('#') {
                continue;
            }
            // "name,url" or "name#url"
            let parsed = if let Some((name, url)) = line.split_once(',') {
                Some((name.trim(), url.trim()))
            } else if let Some(idx) = line.find('#') {
                let (name, url) = line.split_at(idx);
                let url = &url[1..];
                if valid_stream_url(url.trim()) { Some((name.trim(), url.trim())) } else { None }
            } else {
                None
            };
            match parsed {
                Some((name, url)) if valid_stream_url(url) && !name.is_empty() => {
                    channels.push(LiveChannelInput {
                        name: name.to_string(),
                        group: if current_group.is_empty() { "默认分组".into() } else { current_group.clone() },
                        url: url.to_string(),
                        tvg_id: String::new(),
                        logo: String::new(),
                    });
                }
                _ => skipped += 1,
            }
        }
    }

    // dedupe by group + name + url
    let mut seen = std::collections::HashSet::new();
    channels.retain(|c| seen.insert(format!("{}\u{1}{}\u{1}{}", c.group, c.name, c.url)));
    if channels.len() > 20000 {
        channels.truncate(20000);
    }
    if channels.is_empty() {
        return Err(IpcError::new(codes::PLAYLIST_INVALID, "未解析到任何有效频道，请检查 m3u/m3u8/txt 格式"));
    }
    Ok((channels, skipped))
}

pub fn live_decl_to_json(name: &str, url: &str) -> Value {
    json!({ "name": name, "url": url })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_plain_json() {
        let v = parse_json_with_location(r#"{"sites":[]}"#).unwrap();
        assert!(v.get("sites").is_some());
    }

    #[test]
    fn parses_jsonc_comments_and_trailing_commas() {
        let text = "{\n // site list\n \"url\": \"https://example.com/a//b\",\n /* block\n comment */\n \"sites\": [ {\"key\": \"a\", \"name\": \"A\",}, ],\n}\n";
        let v = parse_json_with_location(text).unwrap();
        assert_eq!(v["url"], "https://example.com/a//b");
        assert_eq!(v["sites"][0]["key"], "a");
    }

    #[test]
    fn parses_base64_json_embedded_after_image_with_junk_prefix() {
        let jsonc = "{\n // 图片配置\n \"sites\": [ {\"key\":\"s1\",\"name\":\"S1\",\"api\":\"csp_Test\",\"type\":3,}, ],\n \"lives\": [ {\"name\":\"L1\",\"url\":\"https://example.com/live.txt\"} ]\n}";
        let encoded = base64::engine::general_purpose::STANDARD.encode(jsonc.as_bytes());
        let mut blob: Vec<u8> = vec![0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, b'J', b'F', b'I', b'F', 0xFF, 0xD9];
        blob.extend_from_slice(b"uEfgqFjb**");
        blob.extend_from_slice(encoded.as_bytes());
        // Lossy conversion mirrors how the fetched bytes reach the parser as text.
        let text = String::from_utf8_lossy(&blob);
        let v = parse_json_with_location(&text).unwrap();
        let parsed = parse_config(v);
        assert_eq!(parsed.sites.len(), 1);
        // CatVod Spider sites are runtime-dependent: the config itself is valid and the
        // site stays enabled; availability is verified by the runtime probe.
        assert!(parsed.sites[0].available);
        assert!(!parsed.sites[0].android_only_fields_ignored);
        assert!(parsed.sites[0].unavailable_reason.is_none());
        assert_eq!(parsed.lives.len(), 1);
        assert_eq!(parsed.lives[0].url, "https://example.com/live.txt");
    }

    #[test]
    fn rejects_non_json_content_with_clear_message() {
        let err = parse_json_with_location("<html><body>导航</body></html>").unwrap_err();
        assert!(err.message.contains("不是 JSON 配置"), "unexpected: {}", err.message);
    }

    #[test]
    fn classifies_runtime_sites_as_runtime_dependent() {
        let v = json!({
            "sites": [
                {"key": "js", "name": "JS", "type": 3, "api": "https://ghproxy.net/https://raw.githubusercontent.com/fantaiying7/EXT/refs/heads/main/drpy2.min.js"},
                {"key": "csp", "name": "CSP", "type": 3, "api": "csp_DouDouGuard"},
                {"key": "api", "name": "API", "type": 1, "api": "https://example.com/api.php/provide/vod/"}
            ]
        });
        let parsed = parse_config(v);
        assert_eq!(parsed.sites.len(), 3);
        // JS spider and csp_* Guard spider are both handled by bundled runtimes now;
        // availability is checked by the runtime probe rather than at parse time.
        for s in [&parsed.sites[0], &parsed.sites[1]] {
            assert!(s.available);
            assert!(!s.android_only_fields_ignored);
            assert!(s.unavailable_reason.is_none());
        }
        assert!(parsed.sites[2].available);
    }
}
