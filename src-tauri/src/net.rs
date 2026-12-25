use crate::core::AppCore;
use crate::error::{codes, AppResult, IpcError};
use crate::model::TrustedTarget;
use crate::util::{percent_encode, resolve_url};
use futures_util::StreamExt;
use serde_json::json;
use std::net::IpAddr;
use std::time::Duration;
use tokio::time::timeout;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Zone {
    ConfigMetadata,
    MediaPlayback,
}

impl Zone {
    pub fn key(self) -> &'static str {
        match self {
            Zone::ConfigMetadata => "config_metadata",
            Zone::MediaPlayback => "media_playback",
        }
    }
}

pub struct Fetched {
    pub final_url: String,
    pub status: u16,
    pub content_type: String,
    pub body: Vec<u8>,
}

impl Fetched {
    pub fn text(&self) -> String {
        String::from_utf8_lossy(&self.body).to_string()
    }
}

pub fn is_cloud_metadata(host: &str) -> bool {
    let h = host.trim_matches(|c| c == '[' || c == ']').to_ascii_lowercase();
    matches!(h.as_str(), "169.254.169.254" | "metadata.google.internal" | "metadata" | "fd00:ec2::254" | "100.100.100.200")
}

pub fn is_private_ip(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => {
            v4.is_loopback() || v4.is_private() || v4.is_link_local() || v4.is_unspecified() || v4.is_broadcast() || v4.is_multicast()
        }
        IpAddr::V6(v6) => {
            v6.is_loopback() || v6.is_unspecified() || v6.is_multicast() || (v6.segments()[0] & 0xfe00) == 0xfc00 || (v6.segments()[0] & 0xffc0) == 0xfe80
        }
    }
}

fn ipv4_in_cidr(ip: std::net::Ipv4Addr, target: &str) -> bool {
    let Some((base, bits)) = target.split_once('/') else { return false };
    let Ok(base_ip) = base.parse::<std::net::Ipv4Addr>() else { return false };
    let Ok(bits) = bits.parse::<u32>() else { return false };
    if bits > 32 {
        return false;
    }
    let mask = if bits == 0 { 0u32 } else { u32::MAX << (32 - bits) };
    (u32::from(ip) & mask) == (u32::from(base_ip) & mask)
}

/// Match a host against a trusted target entry (exact host, `*.suffix`, or IPv4 CIDR).
pub fn host_matches_target(host: &str, target: &str) -> bool {
    let host = host.trim_matches(|c| c == '[' || c == ']').to_ascii_lowercase();
    let target = target.trim().to_ascii_lowercase();
    if target.is_empty() {
        return false;
    }
    if target.contains('/') {
        if let Ok(ip) = host.parse::<std::net::Ipv4Addr>() {
            return ipv4_in_cidr(ip, &target);
        }
        return false;
    }
    if let Some(suffix) = target.strip_prefix("*.") {
        return host == suffix || host.ends_with(&format!(".{}", suffix));
    }
    host == target
}

pub fn scope_allows(scope: &str, zone: Zone) -> bool {
    match zone {
        Zone::ConfigMetadata => matches!(scope, "config_metadata" | "both" | "metadata" | "all"),
        Zone::MediaPlayback => matches!(scope, "media_playback" | "both" | "media" | "all"),
    }
}

pub fn list_trusted(conn: &rusqlite::Connection) -> Vec<TrustedTarget> {
    let mut out = Vec::new();
    if let Ok(mut stmt) = conn.prepare("SELECT id, target, scope, note, created_at FROM trusted_target ORDER BY id DESC") {
        if let Ok(rows) = stmt.query_map([], |r| {
            Ok(TrustedTarget {
                id: r.get(0)?,
                target: r.get(1)?,
                scope: r.get(2)?,
                note: r.get(3)?,
                created_at: r.get(4)?,
            })
        }) {
            out.extend(rows.flatten());
        }
    }
    out
}

pub fn trusted_permits(core: &AppCore, host: &str, zone: Zone) -> bool {
    let conn = core.db.lock().unwrap();
    let allow_lan = crate::db::get_setting_bool(&conn, "allow_lan_metadata", false);
    if zone == Zone::ConfigMetadata && !allow_lan {
        return false;
    }
    let targets = list_trusted(&conn);
    targets.iter().any(|t| host_matches_target(host, &t.target) && scope_allows(&t.scope, zone))
}

pub async fn host_is_private(host: &str, port: u16) -> AppResult<bool> {
    let clean = host.trim_matches(|c| c == '[' || c == ']').to_ascii_lowercase();
    if let Ok(ip) = clean.parse::<IpAddr>() {
        return Ok(is_private_ip(ip));
    }
    if clean == "localhost" || clean.ends_with(".local") || clean.ends_with(".localhost") || clean == "local" {
        return Ok(true);
    }
    if clean == "metadata.google.internal" {
        return Ok(true);
    }
    match tokio::net::lookup_host((host, port)).await {
        Ok(addrs) => {
            let ips: Vec<IpAddr> = addrs.map(|a| a.ip()).collect();
            if ips.is_empty() {
                return Err(IpcError::new(codes::NETWORK_ERROR, format!("无法解析域名：{}", host)));
            }
            Ok(ips.iter().any(|ip| is_private_ip(*ip)))
        }
        Err(_) => Err(IpcError::new(codes::NETWORK_ERROR, format!("无法解析域名：{}", host))),
    }
}

pub async fn authorize_url(core: &AppCore, raw: &str, zone: Zone) -> AppResult<url::Url> {
    let parsed = url::Url::parse(raw).map_err(|_| IpcError::new(codes::INVALID_PARAM, "无效的地址"))?;
    if !matches!(parsed.scheme(), "http" | "https") {
        return Err(IpcError::with_meta(
            codes::FORBIDDEN_TARGET,
            format!("不允许的协议：{}", parsed.scheme()),
            json!({ "target": raw, "zone": zone.key(), "reason": "scheme" }),
        ));
    }
    let host = parsed.host_str().ok_or_else(|| IpcError::new(codes::INVALID_PARAM, "地址缺少主机名"))?.to_string();
    if is_cloud_metadata(&host) {
        return Err(IpcError::with_meta(
            codes::FORBIDDEN_TARGET,
            "云元数据地址永不放行",
            json!({ "target": host, "zone": zone.key(), "reason": "cloud_metadata" }),
        ));
    }
    let port = parsed.port_or_known_default().unwrap_or(if parsed.scheme() == "https" { 443 } else { 80 });
    let private = host_is_private(&host, port).await?;
    if private && !trusted_permits(core, &host, zone) {
        return Err(IpcError::with_meta(
            codes::FORBIDDEN_TARGET,
            format!("未授权的内网地址：{}", host),
            json!({ "target": host, "zone": zone.key(), "reason": "private" }),
        ));
    }
    Ok(parsed)
}

pub fn is_cert_error(e: &reqwest::Error) -> bool {
    let mut src: Option<&(dyn std::error::Error + 'static)> = Some(e);
    let mut depth = 0;
    while let Some(s) = src {
        let t = s.to_string().to_ascii_lowercase();
        if t.contains("certificate") || t.contains("unknownissuer") || t.contains("bad signature") || t.contains("cert") && (t.contains("invalid") || t.contains("expired")) {
            return true;
        }
        src = s.source();
        depth += 1;
        if depth > 8 {
            break;
        }
    }
    false
}

fn map_send_error(core: &AppCore, e: reqwest::Error, insecure: bool, host: &str) -> IpcError {
    if e.is_timeout() {
        IpcError::new(codes::TIMEOUT, format!("请求超时：{}", host))
    } else if !insecure && is_cert_error(&e) {
        let _ = core;
        IpcError::with_meta(
            codes::TLS_RISK_ACK_REQUIRED,
            format!("TLS 证书校验失败：{}（如为自有源的自签/非标准证书，需逐源确认风险）", host),
            json!({ "host": host, "tls": true }),
        )
    } else if e.is_connect() {
        IpcError::new(codes::NETWORK_ERROR, format!("无法连接到 {}：网络不可达或源不可用", host))
    } else {
        IpcError::new(codes::UPSTREAM_ERROR, format!("请求失败（{}）：{}", host, e.without_url()))
    }
}

fn build_headers(
    req: reqwest::RequestBuilder,
    headers: &[(String, String)],
    ua: &str,
    referer_default: Option<&str>,
) -> reqwest::RequestBuilder {
    let mut req = req;
    let mut has_ua = false;
    let mut has_referer = false;
    for (k, v) in headers {
        let kl = k.to_ascii_lowercase();
        if matches!(kl.as_str(), "host" | "content-length" | "connection" | "transfer-encoding" | "accept-encoding") {
            continue;
        }
        if kl == "user-agent" {
            has_ua = true;
        }
        if kl == "referer" {
            has_referer = true;
        }
        req = req.header(k.as_str(), v.as_str());
    }
    if !has_ua && !ua.is_empty() {
        req = req.header("User-Agent", ua);
    }
    if !has_referer {
        if let Some(r) = referer_default {
            if !r.is_empty() {
                req = req.header("Referer", r);
            }
        }
    }
    req
}

pub async fn default_ua(core: &AppCore) -> String {
    let conn = core.db.lock().unwrap();
    let ua = crate::db::get_setting_str(&conn, "default_ua", "");
    if ua.trim().is_empty() {
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) SleeTV/1.0".to_string()
    } else {
        ua.trim().to_string()
    }
}

#[allow(clippy::too_many_arguments)]
pub async fn fetch_bytes(
    core: &AppCore,
    url: &str,
    zone: Zone,
    headers: &[(String, String)],
    ua: &str,
    timeout_dur: Duration,
    max_bytes: usize,
    insecure: bool,
    referer_default: Option<&str>,
) -> AppResult<Fetched> {
    let client = if insecure { &core.insecure } else { &core.strict };
    let mut last_err: Option<IpcError> = None;
    for attempt in 0..2u8 {
        let started = std::time::Instant::now();
        let mut current = url.to_string();
        let mut redirected = false;
        for _hop in 0..=3u8 {
            let parsed = authorize_url(core, &current, zone).await?;
            let host = parsed.host_str().unwrap_or("").to_string();
            let req = build_headers(client.get(&current), headers, ua, referer_default);
            let remaining = timeout_dur.saturating_sub(started.elapsed());
            if remaining.is_zero() {
                return Err(IpcError::new(codes::TIMEOUT, format!("请求超时：{}", host)));
            }
            let send = timeout(remaining, req.send()).await;
            let res = match send {
                Err(_) => return Err(IpcError::new(codes::TIMEOUT, format!("请求超时：{}", host))),
                Ok(Err(e)) => {
                    let err = map_send_error(core, e, insecure, &host);
                    // retry once on connection-level errors
                    if err.code == codes::NETWORK_ERROR && attempt == 0 {
                        last_err = Some(err);
                        break;
                    }
                    return Err(err);
                }
                Ok(Ok(r)) => r,
            };
            let status = res.status();
            if status.is_redirection() {
                if let Some(loc) = res.headers().get(reqwest::header::LOCATION).and_then(|v| v.to_str().ok()) {
                    if !redirected && _hop < 3 {
                        current = resolve_url(&current, loc);
                        redirected = true;
                        continue;
                    }
                }
            }
            if status.is_server_error() && attempt == 0 {
                let host2 = host.clone();
                last_err = Some(IpcError::new(codes::HTTP_ERROR, format!("源站返回 HTTP {}（{}）", status.as_u16(), host2)));
                break;
            }
            if !status.is_success() {
                return Err(IpcError::new(codes::HTTP_ERROR, format!("源站返回 HTTP {}（{}）", status.as_u16(), host)));
            }
            let content_type = res
                .headers()
                .get(reqwest::header::CONTENT_TYPE)
                .and_then(|v| v.to_str().ok())
                .unwrap_or("")
                .to_string();
            let remaining = timeout_dur.saturating_sub(started.elapsed());
            let mut body: Vec<u8> = Vec::new();
            let mut stream = res.bytes_stream();
            let read_result: Result<(), IpcError> = {
                let fut = async {
                    while let Some(chunk) = stream.next().await {
                        match chunk {
                            Ok(bytes) => {
                                if body.len() + bytes.len() > max_bytes {
                                    return Err(IpcError::new(codes::UPSTREAM_ERROR, "响应体超过大小限制"));
                                }
                                body.extend_from_slice(&bytes);
                            }
                            Err(e) => {
                                if e.is_timeout() {
                                    return Err(IpcError::new(codes::TIMEOUT, "读取响应超时"));
                                }
                                return Err(IpcError::new(codes::NETWORK_ERROR, "读取响应时连接中断"));
                            }
                        }
                    }
                    Ok(())
                };
                match timeout(remaining, fut).await {
                    Err(_) => Err(IpcError::new(codes::TIMEOUT, format!("读取响应超时：{}", host))),
                    Ok(r) => r,
                }
            };
            read_result?;
            return Ok(Fetched { final_url: current, status: status.as_u16(), content_type, body });
        }
        if attempt == 0 && last_err.is_some() {
            tokio::time::sleep(Duration::from_millis(300)).await;
            continue;
        }
        break;
    }
    Err(last_err.unwrap_or_else(|| IpcError::new(codes::NETWORK_ERROR, "网络请求失败")))
}

/// Fetch text with sane limits.
pub async fn fetch_text(
    core: &AppCore,
    url: &str,
    zone: Zone,
    timeout_dur: Duration,
    max_bytes: usize,
    insecure: bool,
) -> AppResult<Fetched> {
    let ua = default_ua(core).await;
    fetch_bytes(core, url, zone, &[], &ua, timeout_dur, max_bytes, insecure, None).await
}

/// Fetch a Maccms API endpoint for a site context.
pub async fn site_api_get(
    core: &AppCore,
    ctx: &crate::adapters::SiteCtx,
    params: &[(&str, &str)],
    timeout_dur: Duration,
) -> AppResult<serde_json::Value> {
    let prio = crate::scheduler::priority_cell(crate::scheduler::PRIO_BROWSE);
    site_api_get_prio(core, ctx, params, timeout_dur, &prio, None).await
}

/// Scheduled variant of [`site_api_get`] honouring the per-site HTTP gate.
pub async fn site_api_get_prio(
    core: &AppCore,
    ctx: &crate::adapters::SiteCtx,
    params: &[(&str, &str)],
    timeout_dur: Duration,
    prio: &crate::scheduler::PriorityCell,
    group: Option<&str>,
) -> AppResult<serde_json::Value> {
    let _permit = core
        .scheduler
        .acquire(
            crate::scheduler::SchedKind::Http,
            ctx.site_id,
            prio.clone(),
            group.map(|s| s.to_string()),
        )
        .await?;
    let mut parsed = url::Url::parse(&ctx.api_url).map_err(|_| IpcError::new(codes::INVALID_PARAM, "站点 API 地址无效"))?;
    {
        let mut qp = parsed.query_pairs_mut();
        for (k, v) in params {
            qp.append_pair(k, v);
        }
    }
    let headers = crate::adapters::parse_site_headers(&ctx.headers_json);
    let ua = default_ua(core).await;
    let origin = crate::util::origin_of(&ctx.api_url);
    let fetched = fetch_bytes(
        core,
        parsed.as_str(),
        Zone::ConfigMetadata,
        &headers,
        &ua,
        timeout_dur,
        8 * 1024 * 1024,
        ctx.tls_risk_acknowledged,
        Some(&origin),
    )
    .await?;
    let text = fetched.text();
    let clean = text.trim_start_matches('\u{feff}').trim();
    serde_json::from_str::<serde_json::Value>(clean)
        .map_err(|e| IpcError::new(codes::PARSE_ERROR, format!("站点返回的数据不是合法 JSON：{}", e)))
}

pub fn build_proxy_url(port: u16, sid: &str, token: &str, target: &str) -> String {
    format!("http://127.0.0.1:{}/stream/{}?u={}&token={}", port, sid, percent_encode(target), token)
}
