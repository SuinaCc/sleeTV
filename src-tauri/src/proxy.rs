use crate::core::AppCore;
use crate::error::{codes, AppResult, IpcError};
use crate::model::*;
use crate::net::{self, Zone};
use crate::util::*;
use futures_util::StreamExt;
use serde_json::json;
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::{TcpListener, TcpStream};
use tokio::time::timeout;

#[derive(Clone, Debug)]
pub struct ProxySession {
    pub id: String,
    pub token: String,
    pub headers: Vec<(String, String)>,
    pub ua: String,
    pub insecure: bool,
    pub expires_at: i64,
    pub external: bool,
    /// True for JavaSpider playback: the plugin runs inside our own Guard Runtime
    /// and may expose a loopback proxy (e.g. 玩偶哥哥's 夸父/嘟嘟 Nano proxy on
    /// 127.0.0.1:6678) which the Rust playback proxy must be allowed to fetch.
    pub allow_local: bool,
}

pub struct ProxyState {
    pub port: Mutex<u16>,
    pub global_token: String,
    pub sessions: Mutex<HashMap<String, ProxySession>>,
}

impl ProxyState {
    pub fn new() -> Self {
        let token = format!("{}{}", uuid::Uuid::new_v4().simple(), uuid::Uuid::new_v4().simple());
        Self { port: Mutex::new(0), global_token: token, sessions: Mutex::new(HashMap::new()) }
    }
}

pub fn ensure_proxy(core: &Arc<AppCore>) -> AppResult<u16> {
    {
        let guard = core.proxy.port.lock().unwrap();
        if *guard != 0 {
            return Ok(*guard);
        }
    }
    let std_listener = std::net::TcpListener::bind("127.0.0.1:0")
        .map_err(|e| IpcError::new(codes::PROXY_FAILED, format!("本地播放代理启动失败：{}", e)))?;
    let _ = std_listener.set_nonblocking(true);
    let port = std_listener
        .local_addr()
        .map_err(|e| IpcError::new(codes::PROXY_FAILED, format!("本地播放代理地址异常：{}", e)))?
        .port();
    let tokio_listener = TcpListener::from_std(std_listener)
        .map_err(|e| IpcError::new(codes::PROXY_FAILED, format!("本地播放代理初始化失败：{}", e)))?;
    {
        let mut guard = core.proxy.port.lock().unwrap();
        if *guard != 0 {
            return Ok(*guard);
        }
        *guard = port;
    }
    let core2 = core.clone();
    let handle = tokio::runtime::Handle::try_current();
    let spawn_loop = async move {
        loop {
            match tokio_listener.accept().await {
                Ok((stream, _)) => {
                    let c = core2.clone();
                    tokio::spawn(async move {
                        let _ = handle_connection(stream, c).await;
                    });
                }
                Err(_) => {
                    tokio::time::sleep(Duration::from_millis(40)).await;
                }
            }
        }
    };
    match handle {
        Ok(h) => {
            h.spawn(spawn_loop);
        }
        Err(_) => {
            tauri::async_runtime::spawn(spawn_loop);
        }
    }
    Ok(port)
}

pub async fn open_proxy_session(
    core: &Arc<AppCore>,
    target: &str,
    headers: Vec<(String, String)>,
    ua: String,
    insecure: bool,
    ttl_secs: i64,
    external: bool,
    allow_local: bool,
) -> AppResult<ProxyOpenResult> {
    // Authorize the first target before handing out a proxy link.
    if !(allow_local && is_loopback_http(target)) {
        net::authorize_url(core, target, Zone::MediaPlayback).await?;
    }
    let port = ensure_proxy(core)?;
    let sid = uuid::Uuid::new_v4().simple().to_string();
    let token = format!("{}{}", uuid::Uuid::new_v4().simple(), uuid::Uuid::new_v4().simple());
    let expires_at = now_ts() + ttl_secs;
    let session = ProxySession {
        id: sid.clone(),
        token: token.clone(),
        headers,
        ua,
        insecure,
        expires_at,
        external,
        allow_local,
    };
    {
        let mut sessions = core.proxy.sessions.lock().unwrap();
        let now = now_ts();
        sessions.retain(|_, s| s.expires_at > now);
        sessions.insert(sid.clone(), session);
    }
    let url = net::build_proxy_url(port, &sid, &token, target);
    Ok(ProxyOpenResult { proxy_url: url, session_id: sid, expires_at })
}

pub fn close_proxy_session(core: &AppCore, session_id: &str) {
    let mut sessions = core.proxy.sessions.lock().unwrap();
    sessions.remove(session_id);
}

fn query_map(query: &str) -> HashMap<String, String> {
    url::form_urlencoded::parse(query.as_bytes())
        .into_owned()
        .collect::<HashMap<String, String>>()
}

fn status_reason(code: u16) -> &'static str {
    match code {
        200 => "OK",
        204 => "No Content",
        206 => "Partial Content",
        301 => "Moved Permanently",
        302 => "Found",
        303 => "See Other",
        304 => "Not Modified",
        307 => "Temporary Redirect",
        308 => "Permanent Redirect",
        400 => "Bad Request",
        401 => "Unauthorized",
        403 => "Forbidden",
        404 => "Not Found",
        410 => "Gone",
        416 => "Range Not Satisfiable",
        500 => "Internal Server Error",
        502 => "Bad Gateway",
        503 => "Service Unavailable",
        504 => "Gateway Timeout",
        _ => "OK",
    }
}

const CORS_HEADERS: &str = "Access-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, HEAD, OPTIONS\r\nAccess-Control-Allow-Headers: Range, Content-Type, Accept, Origin\r\nAccess-Control-Expose-Headers: Content-Length, Content-Range, Accept-Ranges, Content-Type\r\n";

async fn write_response(
    stream: &mut TcpStream,
    status: u16,
    reason: &str,
    headers: &[(String, String)],
    body: &[u8],
) -> std::io::Result<()> {
    let mut head = format!("HTTP/1.1 {} {}\r\n", status, reason);
    head.push_str(CORS_HEADERS);
    head.push_str("Connection: close\r\n");
    let mut has_len = false;
    for (k, v) in headers {
        if k.eq_ignore_ascii_case("content-length") {
            has_len = true;
        }
        head.push_str(&format!("{}: {}\r\n", k, v));
    }
    if !has_len {
        head.push_str(&format!("Content-Length: {}\r\n", body.len()));
    }
    head.push_str("\r\n");
    stream.write_all(head.as_bytes()).await?;
    if !body.is_empty() {
        stream.write_all(body).await?;
    }
    stream.flush().await
}

async fn write_text(stream: &mut TcpStream, status: u16, text: &str) -> std::io::Result<()> {
    let headers = vec![("Content-Type".to_string(), "text/plain; charset=utf-8".to_string())];
    write_response(stream, status, status_reason(status), &headers, text.as_bytes()).await
}

fn content_type_for_ext(name: &str) -> &'static str {
    let ext = name.rsplit('.').next().unwrap_or("").to_ascii_lowercase();
    match ext.as_str() {
        "png" => "image/png",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "svg" => "image/svg+xml",
        "avif" => "image/avif",
        "bmp" => "image/bmp",
        "ico" => "image/x-icon",
        _ => "image/jpeg",
    }
}

async fn handle_connection(mut stream: TcpStream, core: Arc<AppCore>) -> std::io::Result<()> {
    let mut buf: Vec<u8> = Vec::with_capacity(2048);
    let mut tmp = [0u8; 2048];
    loop {
        if buf.len() > 32768 {
            return Ok(());
        }
        let n = timeout(Duration::from_secs(10), stream.read(&mut tmp)).await.unwrap_or(Ok(0))?;
        if n == 0 {
            break;
        }
        buf.extend_from_slice(&tmp[..n]);
        if buf.windows(4).any(|w| w == b"\r\n\r\n") {
            break;
        }
    }
    if buf.is_empty() {
        return Ok(());
    }
    let text = String::from_utf8_lossy(&buf);
    let mut lines = text.split("\r\n");
    let request_line = lines.next().unwrap_or("");
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("GET").to_ascii_uppercase();
    let target = parts.next().unwrap_or("/").to_string();
    let mut req_headers: Vec<(String, String)> = Vec::new();
    for line in lines {
        if line.is_empty() {
            break;
        }
        if let Some((k, v)) = line.split_once(':') {
            req_headers.push((k.trim().to_ascii_lowercase(), v.trim().to_string()));
        }
    }
    if method == "OPTIONS" {
        let mut head = String::from("HTTP/1.1 204 No Content\r\n");
        head.push_str(CORS_HEADERS);
        head.push_str("Content-Length: 0\r\nConnection: close\r\n\r\n");
        stream.write_all(head.as_bytes()).await?;
        stream.flush().await?;
        return Ok(());
    }
    let (path, query) = match target.split_once('?') {
        Some((p, q)) => (p.to_string(), q.to_string()),
        None => (target.clone(), String::new()),
    };
    let params = query_map(&query);

    // Loopback-only credential document consumed by cloud-drive spiders
    // (`ext["Cloud-drive"]` is rewritten to this URL before every invoke).
    if path == "/pan/cloud-drive.json" {
        let token = params.get("token").cloned().unwrap_or_default();
        if token != core.proxy.global_token {
            return write_text(&mut stream, 403, "forbidden").await;
        }
        let body = crate::pan::credentials_json(&core);
        let headers = vec![
            ("Content-Type".to_string(), "application/json; charset=utf-8".to_string()),
            ("Cache-Control".to_string(), "no-store".to_string()),
        ];
        return write_response(&mut stream, 200, "OK", &headers, body.as_bytes()).await;
    }

    if let Some(name) = path.strip_prefix("/poster/") {
        let token = params.get("token").cloned().unwrap_or_default();
        if token != core.proxy.global_token {
            return write_text(&mut stream, 403, "forbidden").await;
        }
        let valid = !name.is_empty()
            && name.len() < 96
            && !name.contains('/')
            && !name.contains('\\')
            && !name.contains("..")
            && name.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'));
        if !valid {
            return write_text(&mut stream, 400, "bad poster name").await;
        }
        let file = core.posters_dir().join(name);
        match tokio::fs::read(&file).await {
            Ok(bytes) => {
                let headers = vec![
                    ("Content-Type".to_string(), content_type_for_ext(name).to_string()),
                    ("Cache-Control".to_string(), "public, max-age=86400".to_string()),
                ];
                write_response(&mut stream, 200, "OK", &headers, &bytes).await
            }
            Err(_) => write_text(&mut stream, 404, "not found").await,
        }
    } else if let Some(sid) = path.strip_prefix("/stream/") {
        let sid = sid.to_string();
        let token = params.get("token").cloned().unwrap_or_default();
        // `query_map` already percent-decodes once (form_urlencoded), so this is the final
        // target URL. Decoding a second time would corrupt signed URLs that contain
        // percent-escapes (e.g. `%2B`, `%7C`, `%3D`) and make CDNs answer 403.
        let encoded_target = params.get("u").cloned().unwrap_or_default();
        let session = {
            let mut sessions = core.proxy.sessions.lock().unwrap();
            let now = now_ts();
            match sessions.get_mut(&sid) {
                Some(s) => {
                    let expired = now > s.expires_at;
                    if !expired {
                        s.expires_at = now + 6 * 3600;
                    }
                    if expired { sessions.remove(&sid) } else { Some(s.clone()) }
                }
                None => None,
            }
        };
        let Some(session) = session else {
            return write_text(&mut stream, 404, "proxy session expired").await;
        };
        if token != session.token {
            return write_text(&mut stream, 403, "invalid proxy token").await;
        }
        let target_url = encoded_target;
        if target_url.is_empty() || !(target_url.starts_with("http://") || target_url.starts_with("https://")) {
            return write_text(&mut stream, 400, "bad url").await;
        }
        if !(session.allow_local && is_loopback_http(&target_url)) {
            if let Err(e) = net::authorize_url(&core, &target_url, Zone::MediaPlayback).await {
                return write_text(&mut stream, 403, &e.message).await;
            }
        }
        let range_header = req_headers.iter().find(|(k, _)| k == "range").map(|(_, v)| v.clone());
        return proxy_stream(&mut stream, &core, &session, &target_url, range_header, method == "HEAD").await;
    } else {
        write_text(&mut stream, 404, "not found").await
    }
}

fn apply_upstream_headers(
    mut req: reqwest::RequestBuilder,
    session: &ProxySession,
    range: &Option<String>,
) -> reqwest::RequestBuilder {
    let mut has_ua = false;
    for (k, v) in &session.headers {
        let kl = k.to_ascii_lowercase();
        if matches!(kl.as_str(), "host" | "content-length" | "connection" | "transfer-encoding" | "accept-encoding" | "range") {
            continue;
        }
        if kl == "user-agent" {
            has_ua = true;
        }
        req = req.header(k.as_str(), v.as_str());
    }
    if let Some(r) = range {
        req = req.header("Range", r.as_str());
    }
    if !has_ua && !session.ua.is_empty() {
        req = req.header("User-Agent", session.ua.as_str());
    }
    req = req.header("Accept", "*/*");
    req
}

fn is_http(u: &str) -> bool {
    let l = u.to_ascii_lowercase();
    l.starts_with("http://") || l.starts_with("https://")
}

/// True for an HTTP URL pointing at this machine's loopback interface. Used to
/// let JavaSpider playback reach the plugin's own embedded local proxy without
/// requiring the user to whitelist 127.0.0.1 as a trusted target.
pub fn is_loopback_http(raw: &str) -> bool {
    let Ok(p) = url::Url::parse(raw) else { return false };
    if !matches!(p.scheme(), "http" | "https") {
        return false;
    }
    let host = p
        .host_str()
        .map(|h| h.trim_matches(|c| c == '[' || c == ']').to_ascii_lowercase())
        .unwrap_or_default();
    host == "127.0.0.1" || host == "localhost" || host == "::1"
}

/// Byte length covered by `Content-Range: bytes <start>-<end>/<total>`.
fn parse_content_range_len(cr: &str) -> Option<u64> {
    let rest = cr.trim().strip_prefix("bytes ")?;
    let (range, _total) = rest.split_once('/')?;
    let (start, end) = range.trim().split_once('-')?;
    let s: u64 = start.trim().parse().ok()?;
    let e: u64 = end.trim().parse().ok()?;
    if e >= s {
        Some(e - s + 1)
    } else {
        None
    }
}

fn absolute_media_url(base: &str, uri: &str) -> Option<String> {
    let u = uri.trim();
    if u.is_empty() {
        return None;
    }
    if let Some(idx) = u.find("://") {
        let scheme = &u[..idx].to_ascii_lowercase();
        if scheme != "http" && scheme != "https" {
            return None;
        }
        return Some(u.to_string());
    }
    let abs = resolve_url(base, u);
    if is_http(&abs) { Some(abs) } else { None }
}

pub fn rewrite_playlist(text: &str, base: &str, port: u16, sid: &str, token: &str) -> String {
    let mut out = String::with_capacity(text.len() * 2 + 64);
    for line in text.lines() {
        let t = line.trim();
        if t.is_empty() {
            out.push('\n');
            continue;
        }
        if t.starts_with('#') {
            // rewrite URI="..." attributes (EXT-X-KEY, EXT-X-MAP, EXT-X-MEDIA, ...)
            let mut replaced = String::new();
            let mut rest = line;
            while let Some(idx) = rest.find("URI=\"") {
                replaced.push_str(&rest[..idx + 5]);
                let after = &rest[idx + 5..];
                if let Some(end) = after.find('"') {
                    let uri = &after[..end];
                    if let Some(abs) = absolute_media_url(base, uri) {
                        replaced.push_str(&net::build_proxy_url(port, sid, token, &abs));
                    } else {
                        replaced.push_str(uri);
                    }
                    replaced.push('"');
                    rest = &after[end + 1..];
                } else {
                    rest = after;
                    break;
                }
            }
            replaced.push_str(rest);
            out.push_str(&replaced);
            out.push('\n');
        } else if let Some(abs) = absolute_media_url(base, t) {
            out.push_str(&net::build_proxy_url(port, sid, token, &abs));
            out.push('\n');
        } else {
            out.push_str(line);
            out.push('\n');
        }
    }
    out
}

async fn proxy_stream(
    stream: &mut TcpStream,
    core: &Arc<AppCore>,
    session: &ProxySession,
    target_url: &str,
    range: Option<String>,
    head_only: bool,
) -> std::io::Result<()> {
    // Plugin-embedded local proxies (玩偶哥哥's Nano proxy) answer HEAD with 404 and a
    // `Range: bytes=0-0` GET with the whole file, so answer HEAD probes locally.
    if head_only && session.allow_local && is_loopback_http(target_url) {
        let path = target_url.split('?').next().unwrap_or("").to_ascii_lowercase();
        let ct = if path.ends_with(".m3u8") || path.ends_with(".m3u") {
            "application/vnd.apple.mpegurl"
        } else {
            "application/octet-stream"
        };
        let headers = vec![
            ("Content-Type".to_string(), ct.to_string()),
            ("Accept-Ranges".to_string(), "bytes".to_string()),
        ];
        return write_response(stream, 200, "OK", &headers, &[]).await;
    }
    let client = if session.insecure { &core.insecure } else { &core.strict };
    let mut current = target_url.to_string();
    let mut final_res: Option<reqwest::Response> = None;
    for hop in 0..=3u8 {
        if !(session.allow_local && is_loopback_http(&current)) {
            if let Err(e) = net::authorize_url(core, &current, Zone::MediaPlayback).await {
                return write_text(stream, 403, &e.message).await;
            }
        }
        let req = client.request(if head_only { reqwest::Method::HEAD } else { reqwest::Method::GET }, &current);
        let req = apply_upstream_headers(req, session, &range);
        let sent = timeout(Duration::from_secs(20), req.send()).await;
        let res = match sent {
            Err(_) => return write_text(stream, 504, "upstream timeout").await,
            Ok(Err(e)) => {
                let msg = if e.is_timeout() { "upstream timeout".to_string() } else { format!("upstream error: {}", e.without_url()) };
                return write_text(stream, 502, &msg).await;
            }
            Ok(Ok(r)) => r,
        };
        let status = res.status();
        if status.is_redirection() && hop < 3 {
            if let Some(loc) = res.headers().get(reqwest::header::LOCATION).and_then(|v| v.to_str().ok()) {
                let next = resolve_url(&current, loc);
                if is_http(&next) {
                    current = next;
                    continue;
                }
            }
        }
        final_res = Some(res);
        break;
    }
    let Some(res) = final_res else {
        return write_text(stream, 502, "too many redirects").await;
    };
    let status = res.status().as_u16();
    let content_type = res
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_string();
    let content_length = res.headers().get(reqwest::header::CONTENT_LENGTH).and_then(|v| v.to_str().ok()).map(|s| s.to_string());
    let content_range = res.headers().get(reqwest::header::CONTENT_RANGE).and_then(|v| v.to_str().ok()).map(|s| s.to_string());
    let accept_ranges = res.headers().get(reqwest::header::ACCEPT_RANGES).and_then(|v| v.to_str().ok()).map(|s| s.to_string());
    let upstream_chunked = res
        .headers()
        .get(reqwest::header::TRANSFER_ENCODING)
        .and_then(|v| v.to_str().ok())
        .map(|s| s.to_ascii_lowercase().contains("chunked"))
        .unwrap_or(false);
    let final_url = res.url().to_string();

    // Upstream error: pass the status through so the player can diagnose it.
    if status >= 400 {
        let mut body = Vec::new();
        let mut s = res.bytes_stream();
        let _ = timeout(Duration::from_secs(5), async {
            while let Some(Ok(chunk)) = s.next().await {
                if body.len() + chunk.len() > 64 * 1024 {
                    break;
                }
                body.extend_from_slice(&chunk);
            }
        })
        .await;
        let headers = vec![("Content-Type".to_string(), if content_type.is_empty() { "text/plain".to_string() } else { content_type })];
        return write_response(stream, status, status_reason(status), &headers, &body).await;
    }

    // Some spider/plugin proxies (notably 玩偶哥哥's embedded Nano proxy) answer a
    // Range request with `200 OK` + `Content-Range` + `Transfer-Encoding: chunked`
    // and a full-file `Content-Length` while sending only the requested slice.
    // reqwest has already decoded the chunked body, so forward a correct
    // Content-Length derived from Content-Range and emit 206 when a range was asked.
    let range_len = content_range.as_deref().and_then(parse_content_range_len);
    let effective_status = if status == 200 && range.is_some() && range_len.is_some() {
        206
    } else {
        status
    };
    let effective_length: Option<String> = if let Some(n) = range_len {
        Some(n.to_string())
    } else if upstream_chunked || status == 206 {
        // Chunked responses were decoded by reqwest; a stale CL cannot be trusted
        // without Content-Range (the body ends when the connection closes).
        None
    } else {
        content_length.clone()
    };

    if head_only {
        let mut headers: Vec<(String, String)> = Vec::new();
        if !content_type.is_empty() {
            headers.push(("Content-Type".to_string(), content_type));
        }
        if let Some(cl) = effective_length {
            headers.push(("Content-Length".to_string(), cl));
        }
        if let Some(cr) = content_range {
            headers.push(("Content-Range".to_string(), cr));
        }
        headers.push(("Accept-Ranges".to_string(), accept_ranges.unwrap_or_else(|| "bytes".to_string())));
        return write_response(stream, effective_status, status_reason(effective_status), &headers, &[]).await;
    }

    let lower_path = final_url.split('?').next().unwrap_or("").to_ascii_lowercase();
    let ct_lower = content_type.to_ascii_lowercase();
    let playlist_hint = lower_path.ends_with(".m3u8") || lower_path.ends_with(".m3u") || ct_lower.contains("mpegurl") || ct_lower.contains("m3u");

    let mut body_stream = res.bytes_stream();
    let mut first_chunk: Option<Vec<u8>> = None;
    if playlist_hint {
        // read all (capped 16MB)
        let mut all: Vec<u8> = Vec::new();
        while let Some(chunk) = body_stream.next().await {
            match chunk {
                Ok(bytes) => {
                    if all.len() + bytes.len() > 16 * 1024 * 1024 {
                        break;
                    }
                    all.extend_from_slice(&bytes);
                }
                Err(_) => break,
            }
        }
        return send_rewritten_playlist(stream, core, session, &all, &final_url).await;
    }

    // Peek the first chunk to detect playlists served without a hint.
    let first = timeout(Duration::from_secs(20), body_stream.next()).await;
    match first {
        Ok(Some(Ok(bytes))) => {
            let head_trim: Vec<u8> = bytes.iter().skip_while(|b| **b == 0xEF || **b == 0xBB || **b == 0xBF || **b == b' ' || **b == b'\r' || **b == b'\n' || **b == b'\t').take(7).cloned().collect();
            if head_trim == b"#EXTM3U" {
                let mut all = bytes.to_vec();
                while let Some(chunk) = body_stream.next().await {
                    match chunk {
                        Ok(b) => {
                            if all.len() + b.len() > 16 * 1024 * 1024 {
                                break;
                            }
                            all.extend_from_slice(&b);
                        }
                        Err(_) => break,
                    }
                }
                return send_rewritten_playlist(stream, core, session, &all, &final_url).await;
            }
            first_chunk = Some(bytes.to_vec());
        }
        Ok(Some(Err(_))) => return write_text(stream, 502, "upstream stream error").await,
        Ok(None) => {}
        Err(_) => return write_text(stream, 504, "upstream timeout").await,
    }

    // Stream non-playlist bytes through.
    let mut head = format!("HTTP/1.1 {} {}\r\n", effective_status, status_reason(effective_status));
    head.push_str(CORS_HEADERS);
    head.push_str("Connection: close\r\n");
    head.push_str(&format!("Content-Type: {}\r\n", if content_type.is_empty() { "application/octet-stream".to_string() } else { content_type }));
    if let Some(cl) = effective_length {
        head.push_str(&format!("Content-Length: {}\r\n", cl));
    }
    if effective_status == 206 {
        if let Some(cr) = content_range.as_deref() {
            head.push_str(&format!("Content-Range: {}\r\n", cr));
        }
    }
    head.push_str(&format!("Accept-Ranges: {}\r\n", accept_ranges.unwrap_or_else(|| "bytes".to_string())));
    head.push_str("Cache-Control: no-store\r\n\r\n");
    stream.write_all(head.as_bytes()).await?;
    if let Some(chunk) = first_chunk {
        stream.write_all(&chunk).await?;
    }
    while let Some(chunk) = body_stream.next().await {
        match chunk {
            Ok(bytes) => {
                if stream.write_all(&bytes).await.is_err() {
                    break;
                }
            }
            Err(_) => break,
        }
    }
    let _ = stream.flush().await;
    Ok(())
}

async fn send_rewritten_playlist(
    stream: &mut TcpStream,
    core: &AppCore,
    session: &ProxySession,
    bytes: &[u8],
    final_url: &str,
) -> std::io::Result<()> {
    let text = String::from_utf8_lossy(bytes);
    let port = *core.proxy.port.lock().unwrap();
    let rewritten = rewrite_playlist(&text, final_url, port, &session.id, &session.token);
    let headers = vec![
        ("Content-Type".to_string(), "application/vnd.apple.mpegurl".to_string()),
        ("Cache-Control".to_string(), "no-store".to_string()),
    ];
    write_response(stream, 200, "OK", &headers, rewritten.as_bytes()).await
}

// ---------------------------------------------------------------------------
// Poster cache
// ---------------------------------------------------------------------------

fn find_cached_poster(dir: &std::path::Path, hash: &str) -> Option<(String, String, u64)> {
    let exts = ["jpg", "jpeg", "png", "webp", "gif", "avif", "svg"];
    for ext in exts {
        let name = format!("{}.{}", hash, ext);
        let p = dir.join(&name);
        if let Ok(meta) = std::fs::metadata(&p) {
            if meta.is_file() {
                return Some((name, p.to_string_lossy().to_string(), meta.len()));
            }
        }
    }
    None
}

fn local_poster_url(core: &AppCore, port: u16, name: &str) -> String {
    format!("http://127.0.0.1:{}/poster/{}?token={}", port, name, core.proxy.global_token)
}

/// Split CatVod picture hints (`url@Referer=...@User-Agent=...`) into the bare
/// URL plus the header hints the upstream feed asked for. Douban-style feeds
/// (e.g. the 片单 site) attach these to every poster; the CDN rejects requests
/// without the matching Referer, so they must reach the image fetch intact.
fn split_pic_hints(raw: &str) -> (String, Option<String>, Option<String>) {
    let u = raw.trim();
    const MARKERS: [&str; 4] = ["@Referer=", "@User-Agent=", "@Cookie=", "@Headers="];
    let Some(pos) = MARKERS.iter().filter_map(|m| u.find(m)).min() else {
        return (u.to_string(), None, None);
    };
    let url = u[..pos].trim().to_string();
    let mut referer = None;
    let mut ua = None;
    for part in u[pos..].split('@').filter(|s| !s.is_empty()) {
        if let Some(v) = part.strip_prefix("Referer=") {
            let v = v.trim();
            if !v.is_empty() {
                referer = Some(v.to_string());
            }
        } else if let Some(v) = part.strip_prefix("User-Agent=") {
            let v = v.trim();
            if !v.is_empty() {
                ua = Some(v.to_string());
            }
        }
    }
    (url, referer, ua)
}

/// Referer required by some image CDNs: Douban's doubanio.com answers requests
/// that carry no Referer at all with HTTP 418 and an HTML body.
fn fallback_pic_referer(url: &str) -> Option<&'static str> {
    let host = url::Url::parse(url).ok()?.host_str()?.to_ascii_lowercase();
    let douban = host == "doubanio.com"
        || host.ends_with(".doubanio.com")
        || host == "douban.com"
        || host.ends_with(".douban.com");
    if douban { Some("https://movie.douban.com/") } else { None }
}

pub async fn poster_fetch(core: &Arc<AppCore>, url: String, site_id: Option<i64>) -> AppResult<PosterResult> {
    let (url, hint_referer, hint_ua) = split_pic_hints(&url);
    // Load site headers if available (ignore errors).
    let mut headers: Vec<(String, String)> = Vec::new();
    let mut insecure = false;
    let mut referer = String::new();
    if let Some(sid) = site_id {
        let conn = core.db.lock().unwrap();
        if let Some((site, source, _ctx)) = crate::db::site_ctx(&conn, sid) {
            headers = crate::adapters::parse_site_headers(&site.headers_json);
            insecure = source.tls_risk_acknowledged;
            referer = origin_of(&site.api_url);
        }
    }
    // Absolute http(s) URLs are used as-is; relative cover paths are resolved
    // against the site's api origin so upstream feeds with relative covers work.
    let absolute = url::Url::parse(&url).map(|u| matches!(u.scheme(), "http" | "https")).unwrap_or(false);
    let url = if absolute || referer.is_empty() { url } else { crate::util::resolve_url(&referer, &url) };
    let parsed = url::Url::parse(&url).map_err(|_| IpcError::new(codes::INVALID_PARAM, "海报地址无效"))?;
    if !matches!(parsed.scheme(), "http" | "https") {
        return Err(IpcError::new(codes::INVALID_PARAM, "海报地址协议无效"));
    }
    let port = ensure_proxy(core)?;
    let hash = short_hash(&url);
    let dir = core.posters_dir();
    if let Some((name, path, size)) = find_cached_poster(&dir, &hash) {
        return Ok(PosterResult { url: local_poster_url(core, port, &name), asset_path: path, from_cache: true, byte_size: size });
    }
    let _permit = core.poster_sem.acquire().await.map_err(|_| IpcError::new(codes::CACHE_ERROR, "海报下载队列不可用"))?;
    // Re-check cache after waiting for the semaphore.
    if let Some((name, path, size)) = find_cached_poster(&dir, &hash) {
        return Ok(PosterResult { url: local_poster_url(core, port, &name), asset_path: path, from_cache: true, byte_size: size });
    }
    let ua = match hint_ua {
        Some(u) => u,
        None => net::default_ua(core).await,
    };
    // Picture hints win over the site origin; Douban-style hosts need a Referer
    // even when the feed/site provides none.
    let referer = hint_referer
        .or_else(|| if referer.is_empty() { None } else { Some(referer.clone()) })
        .or_else(|| fallback_pic_referer(&url).map(|s| s.to_string()))
        .unwrap_or_default();
    let fetched = net::fetch_bytes(
        core,
        &url,
        Zone::ConfigMetadata,
        &headers,
        &ua,
        Duration::from_secs(12),
        4 * 1024 * 1024,
        insecure,
        if referer.is_empty() { None } else { Some(&referer) },
    )
    .await?;
    if fetched.body.is_empty() {
        return Err(IpcError::new(codes::PARSE_ERROR, "图片内容为空"));
    }
    let ct = fetched.content_type.to_ascii_lowercase();
    if ct.starts_with("text/") || ct.contains("json") || ct.contains("html") {
        return Err(IpcError::new(codes::PARSE_ERROR, "响应不是图片"));
    }
    let fallback_ext = extension_from_url(&url);
    let ext = match ct.as_str() {
        s if s.contains("png") => "png",
        s if s.contains("webp") => "webp",
        s if s.contains("gif") => "gif",
        s if s.contains("svg") => "svg",
        s if s.contains("avif") => "avif",
        _ => fallback_ext.as_deref().unwrap_or("jpg"),
    };
    let ext = if matches!(ext, "jpg" | "jpeg" | "png" | "webp" | "gif" | "svg" | "avif") { ext } else { "jpg" };
    let name = format!("{}.{}", hash, if ext == "jpeg" { "jpg" } else { ext });
    let path = dir.join(&name);
    std::fs::write(&path, &fetched.body).map_err(|e| IpcError::new(codes::CACHE_ERROR, format!("海报缓存写入失败：{}", e)))?;
    Ok(PosterResult {
        url: local_poster_url(core, port, &name),
        asset_path: path.to_string_lossy().to_string(),
        from_cache: false,
        byte_size: fetched.body.len() as u64,
    })
}

pub fn poster_purge(core: &AppCore, older_than_days: Option<u32>) -> PosterPurgeResult {
    let dir = core.posters_dir();
    let mut removed = 0usize;
    let mut freed = 0u64;
    let cutoff = older_than_days.map(|d| {
        SystemTime::now().checked_sub(Duration::from_secs(d as u64 * 86400)).unwrap_or(SystemTime::UNIX_EPOCH)
    });
    if let Ok(entries) = std::fs::read_dir(&dir) {
        for entry in entries.flatten() {
            let Ok(meta) = entry.metadata() else { continue };
            if !meta.is_file() {
                continue;
            }
            let expired = match cutoff {
                Some(c) => meta.modified().map(|m| m < c).unwrap_or(true),
                None => true,
            };
            if expired && std::fs::remove_file(entry.path()).is_ok() {
                removed += 1;
                freed += meta.len();
            }
        }
    }
    PosterPurgeResult { removed_files: removed, freed_bytes: freed }
}

pub fn poster_stats(core: &AppCore) -> (usize, u64) {
    let dir = core.posters_dir();
    let mut count = 0usize;
    let mut bytes = 0u64;
    if let Ok(entries) = std::fs::read_dir(&dir) {
        for entry in entries.flatten() {
            if let Ok(meta) = entry.metadata() {
                if meta.is_file() {
                    count += 1;
                    bytes += meta.len();
                }
            }
        }
    }
    (count, bytes)
}

pub fn _unused_json() -> serde_json::Value {
    json!({})
}
