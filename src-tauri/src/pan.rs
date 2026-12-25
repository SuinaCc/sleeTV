//! Cloud-drive (网盘) QR-code login for TVBox-compatible spiders.
//!
//! Many 4K / "原盘" TVBox sources (玩偶哥哥, 剧集四盘, 盘搜…) keep their media on
//! cloud drives (Quark / UC / Aliyun / Baidu). Their spiders read the user's own
//! cookies from a `Cloud-drive` JSON file and fail with "未扫码登录无法观看" when
//! it is missing. SleeTV lets the user scan the *official* login QR code of each
//! drive here, stores the resulting cookie locally, serves it to the spider
//! through the loopback proxy (`/pan/cloud-drive.json`) and rewrites the site
//! `ext` to point at that endpoint.
//!
//! No credentials are bundled or logged; they live only in the local SQLite DB.

use crate::core::AppCore;
use crate::error::{codes, AppResult, IpcError, Resp};
use crate::util::now_ts;
use base64::Engine as _;
use serde::Serialize;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::State;

const PC_UA: &str =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const HTTP_TIMEOUT: Duration = Duration::from_secs(12);

pub const PROVIDERS: [(&str, &str, &str, &str); 4] = [
    ("quark", "夸克网盘", "夸克 App", "用于夸克分享线路（如玩偶哥哥的「夸父」4K 原盘线路）"),
    ("uc", "UC 网盘", "UC 浏览器", "用于 UC 分享线路（如「优汐」线路）"),
    ("ali", "阿里云盘", "阿里云盘 App", "用于阿里云盘分享线路"),
    ("baidu", "百度网盘", "百度网盘 App", "用于百度网盘分享线路（如玩偶哥哥的「嘟嘟」线路）"),
];

#[derive(Serialize, Clone, Debug)]
pub struct PanProviderStatus {
    pub provider: String,
    pub name: String,
    pub app_name: String,
    pub hint: String,
    pub logged_in: bool,
    pub updated_at: i64,
    pub account: String,
}

#[derive(Serialize, Clone, Debug)]
pub struct PanQrStart {
    pub session_id: String,
    pub provider: String,
    /// Text to encode as a QR code (Quark / UC / Ali / 115).
    pub qr_content: String,
    /// Server-rendered QR image as a data URL (Baidu returns PNG directly).
    pub qr_image: String,
    pub message: String,
}

#[derive(Serialize, Clone, Debug)]
pub struct PanQrPoll {
    pub state: String,
    pub message: String,
    pub provider: String,
    pub providers: Vec<PanProviderStatus>,
}

// ---------------------------------------------------------------------------
// DB helpers
// ---------------------------------------------------------------------------

pub fn load_accounts(core: &AppCore) -> HashMap<String, (String, String, i64, String)> {
    let conn = core.db.lock().unwrap();
    let mut out = HashMap::new();
    if let Ok(mut st) = conn.prepare("SELECT provider, credential, extra, updated_at, label FROM pan_account") {
        if let Ok(rows) = st.query_map([], |r| {
            Ok((
                r.get::<_, String>(0)?,
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, i64>(3)?,
                r.get::<_, String>(4)?,
            ))
        }) {
            for row in rows.flatten() {
                out.insert(row.0.clone(), (row.1, row.2, row.3, row.4));
            }
        }
    }
    out
}

fn save_account(core: &AppCore, provider: &str, credential: &str, extra: &str, label: &str) -> AppResult<()> {
    let conn = core.db.lock().unwrap();
    conn.execute(
        "INSERT INTO pan_account (provider, credential, extra, label, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(provider) DO UPDATE SET credential = excluded.credential, extra = excluded.extra,
         label = excluded.label, updated_at = excluded.updated_at",
        rusqlite::params![provider, credential, extra, label, now_ts()],
    )
    .map_err(|e| IpcError::new(codes::DB_ERROR, format!("保存网盘凭据失败：{}", e)))?;
    Ok(())
}

fn delete_account(core: &AppCore, provider: &str) -> AppResult<()> {
    let conn = core.db.lock().unwrap();
    conn.execute("DELETE FROM pan_account WHERE provider = ?1", rusqlite::params![provider])
        .map_err(|e| IpcError::new(codes::DB_ERROR, format!("清除网盘凭据失败：{}", e)))?;
    Ok(())
}

/// JSON document served to spiders as their `Cloud-drive` config file.
/// Key names mirror what the Pan / Cloud_* spider classes read.
pub fn credentials_json(core: &AppCore) -> String {
    let accounts = load_accounts(core);
    let get = |p: &str| accounts.get(p).map(|x| x.0.clone()).unwrap_or_default();
    let extra = |p: &str| -> Value {
        accounts
            .get(p)
            .and_then(|x| serde_json::from_str::<Value>(&x.1).ok())
            .unwrap_or(Value::Null)
    };
    let quark = get("quark");
    let uc = get("uc");
    let uc_token = extra("uc").get("ucToken").and_then(|v| v.as_str()).unwrap_or("").to_string();
    let ali = get("ali");
    let baidu = get("baidu");
    let bd_extra = extra("baidu");
    let bdstoken = bd_extra.get("bdstoken").and_then(|v| v.as_str()).unwrap_or("").to_string();
    let ptoken = bd_extra.get("ptoken").and_then(|v| v.as_str()).unwrap_or("").to_string();
    json!({
        "quarkCookie": quark,
        "quark_cookie": quark,
        "ucCookie": uc,
        "uc_cookie": uc,
        "ucToken": uc_token,
        "token": ali,
        "aliToken": ali,
        "tokenmToken": ali,
        "baiduCookie": baidu,
        "baidu_cookie": baidu,
        // WoGG's Cloud_baidu reads the Baidu cookie from `bdCk` (not baiduCookie).
        "bdCk": baidu,
        // Values fetched from pan.baidu.com/api/gettemplatevariable; used to build
        // the logged-in session struct (bdstoken/ptoken) on top of the raw cookie.
        "bdstoken": bdstoken,
        "ptoken": ptoken,
        "pikpakToken": "",
    })
    .to_string()
}

fn statuses(core: &AppCore) -> Vec<PanProviderStatus> {
    let accounts = load_accounts(core);
    PROVIDERS
        .iter()
        .map(|(id, name, app, hint)| {
            let acc = accounts.get(*id);
            let logged = acc
                .as_ref()
                .map(|(cred, _, _, _)| !cred.trim().is_empty())
                .unwrap_or(false);
            PanProviderStatus {
                provider: (*id).to_string(),
                name: (*name).to_string(),
                app_name: (*app).to_string(),
                hint: (*hint).to_string(),
                logged_in: logged,
                updated_at: acc.map(|x| x.2).unwrap_or(0),
                account: acc.map(|x| x.3.clone()).unwrap_or_default(),
            }
        })
        .collect()
}

/// Drop cached spider instances and cached catalog/search pages so the newly
/// injected credentials take effect immediately (spiders read the cookie once
/// during `init`).
async fn notify_changed(core: &Arc<AppCore>) {
    {
        let mut caches = core.caches.lock().unwrap();
        caches.search_results.clear();
        caches.details.clear();
        caches.catalog_pages.clear();
        caches.categories.clear();
    }
    crate::spider::destroy_all(core).await;
}

// ---------------------------------------------------------------------------
// QR sessions
// ---------------------------------------------------------------------------

#[derive(Clone)]
struct QrSession {
    id: String,
    provider: String,
    qr_content: String,
    qr_image: String,
    token: String,
    request_id: String,
    ck: String,
    t: String,
    sign: String,
    created: Instant,
}

fn sessions() -> &'static Mutex<HashMap<String, QrSession>> {
    static S: OnceLock<Mutex<HashMap<String, QrSession>>> = OnceLock::new();
    S.get_or_init(|| Mutex::new(HashMap::new()))
}

fn put_session(s: QrSession) {
    let mut m = sessions().lock().unwrap();
    m.retain(|_, x| x.created.elapsed() < Duration::from_secs(300));
    m.insert(s.id.clone(), s);
}

fn get_session(id: &str) -> Option<QrSession> {
    let mut m = sessions().lock().unwrap();
    m.retain(|_, x| x.created.elapsed() < Duration::from_secs(300));
    m.get(id).cloned()
}

// ---------------------------------------------------------------------------
// Small HTTP / cookie helpers
// ---------------------------------------------------------------------------

fn http_err(e: reqwest::Error) -> IpcError {
    if e.is_timeout() {
        IpcError::new(codes::TIMEOUT, "网盘认证服务响应超时，请检查网络后重试")
    } else {
        IpcError::new(codes::NETWORK_ERROR, format!("无法连接网盘认证服务：{}", e))
    }
}

async fn get_text(core: &Arc<AppCore>, url: &str, referer: &str) -> AppResult<(u16, String)> {
    let mut rb = core.strict.get(url).header("User-Agent", PC_UA).header("Accept", "*/*");
    if !referer.is_empty() {
        rb = rb.header("Referer", referer);
    }
    let resp = match tokio::time::timeout(HTTP_TIMEOUT, rb.send()).await {
        Ok(Ok(r)) => r,
        Ok(Err(e)) => return Err(http_err(e)),
        Err(_) => return Err(IpcError::new(codes::TIMEOUT, "网盘认证服务响应超时")),
    };
    let status = resp.status().as_u16();
    let text = resp.text().await.map_err(http_err)?;
    Ok((status, text))
}

async fn get_json(core: &Arc<AppCore>, url: &str, referer: &str) -> AppResult<Value> {
    let (status, text) = get_text(core, url, referer).await?;
    if !(200..300).contains(&status) {
        return Err(IpcError::new(codes::HTTP_ERROR, format!("网盘认证接口返回 HTTP {}", status)));
    }
    parse_json_loose(&text)
}

fn parse_json_loose(text: &str) -> AppResult<Value> {
    let t = text.trim().trim_start_matches('\u{feff}');
    if let Ok(v) = serde_json::from_str::<Value>(t) {
        return Ok(v);
    }
    // Some endpoints wrap JSON in a JSONP callback or prefix text.
    if let (Some(a), Some(b)) = (t.find('{'), t.rfind('}')) {
        if b > a {
            if let Ok(v) = serde_json::from_str::<Value>(&t[a..=b]) {
                return Ok(v);
            }
        }
    }
    Err(IpcError::new(codes::PARSE_ERROR, "网盘认证服务返回了无法解析的内容"))
}

fn parse_cookie_string(raw: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    for pair in raw.split(';') {
        if let Some((k, v)) = pair.split_once('=') {
            let k = k.trim();
            let v = v.trim();
            if !k.is_empty() && !v.is_empty() {
                map.insert(k.to_string(), v.to_string());
            }
        }
    }
    map
}

fn format_cookies(map: &HashMap<String, String>) -> String {
    map.iter()
        .filter(|(k, v)| !k.is_empty() && !v.is_empty())
        .map(|(k, v)| format!("{}={}", k, v))
        .collect::<Vec<_>>()
        .join("; ")
}

fn has_cookie(map: &HashMap<String, String>, key: &str) -> bool {
    map.get(key).map(|v| !v.is_empty()).unwrap_or(false)
}

fn collect_set_cookies(headers: &reqwest::header::HeaderMap, out: &mut HashMap<String, String>) {
    for sc in headers.get_all(reqwest::header::SET_COOKIE).iter() {
        let Ok(text) = sc.to_str() else { continue };
        let first = text.split(';').next().unwrap_or("").trim();
        let Some((k, v)) = first.split_once('=') else { continue };
        let k = k.trim();
        let v = v.trim();
        if k.is_empty() {
            continue;
        }
        let lower = text.to_ascii_lowercase();
        if v.is_empty() || v.eq_ignore_ascii_case("deleted") || lower.contains("max-age=0") {
            continue;
        }
        out.insert(k.to_string(), v.to_string());
    }
}

/// Follow HTTPS redirects manually while collecting every `Set-Cookie`.
async fn fetch_collect(
    core: &Arc<AppCore>,
    start_url: &str,
    extra_headers: &[(&str, &str)],
    cookies: &mut HashMap<String, String>,
    max_hops: usize,
) -> AppResult<()> {
    let mut current = start_url.to_string();
    for _ in 0..=max_hops {
        let parsed = url::Url::parse(&current).map_err(|_| IpcError::new(codes::BAD_REQUEST, "无效的认证地址"))?;
        if parsed.scheme() != "https" {
            break;
        }
        let mut rb = core
            .strict
            .get(&current)
            .header("User-Agent", PC_UA)
            .header("Accept", "*/*");
        for (k, v) in extra_headers {
            rb = rb.header(*k, *v);
        }
        let ck = format_cookies(cookies);
        if !ck.is_empty() {
            rb = rb.header("Cookie", ck);
        }
        let resp = match tokio::time::timeout(HTTP_TIMEOUT, rb.send()).await {
            Ok(Ok(r)) => r,
            Ok(Err(_)) => break,
            Err(_) => break,
        };
        collect_set_cookies(resp.headers(), cookies);
        let status = resp.status().as_u16();
        if matches!(status, 301 | 302 | 303 | 307 | 308) {
            let loc = resp
                .headers()
                .get(reqwest::header::LOCATION)
                .and_then(|v| v.to_str().ok())
                .unwrap_or("")
                .trim()
                .to_string();
            if loc.is_empty() {
                break;
            }
            match parsed.join(&loc) {
                Ok(next) if next.scheme() == "https" => current = next.to_string(),
                _ => break,
            }
            continue;
        }
        break;
    }
    Ok(())
}

fn urlenc(s: &str) -> String {
    url::form_urlencoded::byte_serialize(s.as_bytes()).collect()
}

// ---------------------------------------------------------------------------
// Provider flows
// ---------------------------------------------------------------------------

async fn start_quark(core: &Arc<AppCore>) -> AppResult<QrSession> {
    let req_id = uuid::Uuid::new_v4().to_string();
    let url = format!(
        "https://uop.quark.cn/cas/ajax/getTokenForQrcodeLogin?client_id=532&v=1.2&request_id={}",
        urlenc(&req_id)
    );
    let v = get_json(core, &url, "https://pan.quark.cn/").await?;
    if v.get("status").and_then(|x| x.as_i64()) != Some(2000000) {
        return Err(IpcError::new(codes::UPSTREAM_ERROR, "夸克二维码获取失败，请重试"));
    }
    let token = v
        .pointer("/data/members/token")
        .and_then(|x| x.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if token.is_empty() {
        return Err(IpcError::new(codes::UPSTREAM_ERROR, "夸克未返回二维码令牌"));
    }
    let qr = format!(
        "https://su.quark.cn/4_eMHBJ?token={}&client_id=532&ssb=weblogin&uc_param_str=&uc_biz_str=S%3Acustom%7COPT%3ASAREA%400%7COPT%3AIMMERSIVE%401%7COPT%3ABACK_BTN_STYLE%400",
        urlenc(&token)
    );
    Ok(new_session("quark", &qr, "", &token, &req_id, "", "", ""))
}

async fn enrich_quark(core: &Arc<AppCore>, raw: &str) -> String {
    let mut cookies = parse_cookie_string(raw);
    if cookies.is_empty() {
        return String::new();
    }
    if !has_cookie(&cookies, "__puus") {
        let hdrs = [("Referer", "https://pan.quark.cn/"), ("Origin", "https://pan.quark.cn")];
        let _ = fetch_collect(
            core,
            "https://drive-pc.quark.cn/1/clouddrive/config?pr=ucpro&fr=pc",
            &hdrs,
            &mut cookies,
            2,
        )
        .await;
        if !has_cookie(&cookies, "__puus") {
            let _ = fetch_collect(
                core,
                "https://drive-pc.quark.cn/1/clouddrive/file/sort?pr=ucpro&fr=pc&pdir_fid=0&_page=1&_size=1&_fetch_total=0&_fetch_sub_dirs=0",
                &hdrs,
                &mut cookies,
                2,
            )
            .await;
        }
    }
    if has_cookie(&cookies, "__pus") || has_cookie(&cookies, "__puus") {
        format_cookies(&cookies)
    } else {
        String::new()
    }
}

async fn poll_quark(core: &Arc<AppCore>, s: &QrSession) -> AppResult<PollOutcome> {
    let url = format!(
        "https://uop.quark.cn/cas/ajax/getServiceTicketByQrcodeToken?client_id=532&v=1.2&token={}&request_id={}",
        urlenc(&s.token),
        urlenc(&s.request_id)
    );
    let v = match tokio::time::timeout(HTTP_TIMEOUT, get_json(core, &url, "https://pan.quark.cn/")).await {
        Ok(Ok(v)) => v,
        Ok(Err(e)) => return Err(e),
        Err(_) => return Ok(PollOutcome::waiting("等待夸克 App 扫码确认…")),
    };
    match v.get("status").and_then(|x| x.as_i64()).unwrap_or(-1) {
        50004001 => Ok(PollOutcome::waiting("等待夸克 App 扫码确认…")),
        50004002 => Ok(PollOutcome::expired("二维码已过期，请点刷新")),
        2000000 => {
            let ticket = v
                .pointer("/data/members/service_ticket")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .trim()
                .to_string();
            if ticket.is_empty() {
                return Ok(PollOutcome::waiting("正在等待夸克凭证…"));
            }
            let mut cookies = HashMap::new();
            let hdrs = [("Referer", "https://pan.quark.cn/")];
            let info_url = format!("https://pan.quark.cn/account/info?st={}&lw=scan", urlenc(&ticket));
            fetch_collect(core, &info_url, &hdrs, &mut cookies, 4).await?;
            let merged = enrich_quark(core, &format_cookies(&cookies)).await;
            if merged.is_empty() {
                return Ok(PollOutcome::error("夸克登录成功但未换取到有效 Cookie，请重试"));
            }
            Ok(PollOutcome::confirmed(merged, "", "夸克网盘已登录"))
        }
        _ => Ok(PollOutcome::waiting("等待夸克 App 确认…")),
    }
}

async fn start_uc(core: &Arc<AppCore>) -> AppResult<QrSession> {
    let req_id = uuid::Uuid::new_v4().to_string();
    let url = format!(
        "https://api.open.uc.cn/cas/ajax/getTokenForQrcodeLogin?client_id=381&v=1.2&request_id={}",
        urlenc(&req_id)
    );
    let v = get_json(core, &url, "https://drive.uc.cn/").await?;
    if v.get("status").and_then(|x| x.as_i64()) != Some(2000000) {
        return Err(IpcError::new(codes::UPSTREAM_ERROR, "UC 网盘二维码获取失败，请重试"));
    }
    let token = v
        .pointer("/data/members/token")
        .and_then(|x| x.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if token.is_empty() {
        return Err(IpcError::new(codes::UPSTREAM_ERROR, "UC 网盘未返回二维码令牌"));
    }
    let qr = format!(
        "https://su.uc.cn/1_n0ZCv?uc_param_str=dsdnfrpfbivesscpgimibtbmnijblauputogpintnwktprchmt&token={}&client_id=381&uc_biz_str=S%3Acustom%7CC%3Atitlebar_fix",
        urlenc(&token)
    );
    Ok(new_session("uc", &qr, "", &token, &req_id, "", "", ""))
}

async fn enrich_uc(core: &Arc<AppCore>, raw: &str) -> String {
    let mut cookies = parse_cookie_string(raw);
    if cookies.is_empty() {
        return String::new();
    }
    if !has_cookie(&cookies, "__puus") {
        let hdrs = [("Referer", "https://drive.uc.cn/"), ("Origin", "https://drive.uc.cn")];
        let _ = fetch_collect(
            core,
            "https://pc-api.uc.cn/1/clouddrive/config?pr=UCBrowser&fr=pc",
            &hdrs,
            &mut cookies,
            2,
        )
        .await;
        if !has_cookie(&cookies, "__puus") {
            let _ = fetch_collect(
                core,
                "https://pc-api.uc.cn/1/clouddrive/file/sort?pr=UCBrowser&fr=pc&pdir_fid=0&_page=1&_size=1&_fetch_total=0&_fetch_sub_dirs=0",
                &hdrs,
                &mut cookies,
                2,
            )
            .await;
        }
    }
    if has_cookie(&cookies, "__pus") || has_cookie(&cookies, "__puus") {
        format_cookies(&cookies)
    } else {
        String::new()
    }
}

async fn poll_uc(core: &Arc<AppCore>, s: &QrSession) -> AppResult<PollOutcome> {
    let url = format!(
        "https://api.open.uc.cn/cas/ajax/getServiceTicketByQrcodeToken?client_id=381&v=1.2&token={}&request_id={}",
        urlenc(&s.token),
        urlenc(&s.request_id)
    );
    let v = match tokio::time::timeout(HTTP_TIMEOUT, get_json(core, &url, "https://drive.uc.cn/")).await {
        Ok(Ok(v)) => v,
        Ok(Err(e)) => return Err(e),
        Err(_) => return Ok(PollOutcome::waiting("等待 UC 浏览器扫码确认…")),
    };
    match v.get("status").and_then(|x| x.as_i64()).unwrap_or(-1) {
        50004001 => Ok(PollOutcome::waiting("等待 UC 浏览器扫码确认…")),
        50004002 => Ok(PollOutcome::expired("二维码已过期，请点刷新")),
        2000000 => {
            let ticket = v
                .pointer("/data/members/service_ticket")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .trim()
                .to_string();
            if ticket.is_empty() {
                return Ok(PollOutcome::waiting("正在等待 UC 凭证…"));
            }
            let mut cookies = HashMap::new();
            let hdrs = [("Referer", "https://drive.uc.cn/")];
            let info_url = format!(
                "https://drive.uc.cn/account/info?st={}&fr=pc&platform=pc",
                urlenc(&ticket)
            );
            fetch_collect(core, &info_url, &hdrs, &mut cookies, 4).await?;
            let merged = enrich_uc(core, &format_cookies(&cookies)).await;
            if merged.is_empty() {
                return Ok(PollOutcome::error("UC 登录成功但未换取到有效 Cookie，请重试"));
            }
            Ok(PollOutcome::confirmed(merged, "", "UC 网盘已登录"))
        }
        _ => Ok(PollOutcome::waiting("等待 UC 确认…")),
    }
}

async fn start_ali(core: &Arc<AppCore>) -> AppResult<QrSession> {
    let url = "https://passport.aliyundrive.com/newlogin/qrcode/generate.do?appName=aliyun_drive&fromSite=52&appEntrance=web&isMobile=false&lang=zh_CN&returnUrl=&bizParams=&_bx-v=2.2.3";
    let v = get_json(core, url, "https://www.alipan.com/").await?;
    let ok = v.pointer("/content/success").and_then(|x| x.as_bool()).unwrap_or(false);
    let data = v.pointer("/content/data");
    if !ok || data.is_none() {
        return Err(IpcError::new(codes::UPSTREAM_ERROR, "阿里云盘二维码获取失败，请重试"));
    }
    let data = data.unwrap();
    let qr = data.get("codeContent").and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
    let ck = data.get("ck").and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
    let t = data
        .get("t")
        .and_then(|x| x.as_i64().or_else(|| x.as_str().and_then(|s| s.parse().ok())))
        .unwrap_or(0)
        .to_string();
    if qr.is_empty() || ck.is_empty() || t == "0" {
        return Err(IpcError::new(codes::UPSTREAM_ERROR, "阿里云盘返回二维码参数不完整"));
    }
    Ok(new_session("ali", &qr, "", "", "", &ck, &t, ""))
}

async fn poll_ali(core: &Arc<AppCore>, s: &QrSession) -> AppResult<PollOutcome> {
    let url = "https://passport.aliyundrive.com/newlogin/qrcode/query.do?appName=aliyun_drive&fromSite=52&_bx-v=2.2.3";
    let body = format!(
        "t={}&ck={}&appName=aliyun_drive&appEntrance=web&isMobile=false&lang=zh_CN&returnUrl=&fromSite=52&bizParams=&navlanguage=zh-CN&navPlatform=MacIntel",
        urlenc(&s.t),
        urlenc(&s.ck)
    );
    let rb = core
        .strict
        .post(url)
        .header("User-Agent", PC_UA)
        .header("Referer", "https://passport.aliyundrive.com/")
        .header("Content-Type", "application/x-www-form-urlencoded; charset=UTF-8")
        .body(body);
    let resp = match tokio::time::timeout(HTTP_TIMEOUT, rb.send()).await {
        Ok(Ok(r)) => r,
        Ok(Err(e)) => return Err(http_err(e)),
        Err(_) => return Ok(PollOutcome::waiting("等待阿里云盘扫码…")),
    };
    let text = resp.text().await.map_err(http_err)?;
    let v = parse_json_loose(&text)?;
    let data = match v.pointer("/content/data") {
        Some(d) if !d.is_null() => d,
        _ => return Ok(PollOutcome::waiting("等待阿里云盘扫码…")),
    };
    let status = data.get("qrCodeStatus").and_then(|x| x.as_str()).unwrap_or("").to_ascii_uppercase();
    match status.as_str() {
        "NEW" => Ok(PollOutcome::waiting("等待阿里云盘 App 扫码确认…")),
        "SCANED" | "SCANNED" => Ok(PollOutcome::scanned("已扫码，请在阿里云盘 App 点「确认登录」")),
        "EXPIRED" | "CANCELED" => Ok(PollOutcome::expired("二维码已过期或取消，请点刷新")),
        "CONFIRMED" => {
            let biz = data.get("bizExt").and_then(|x| x.as_str()).unwrap_or("");
            match extract_ali_refresh_token(biz) {
                Some(token) => Ok(PollOutcome::confirmed(token, "", "阿里云盘已登录")),
                None => Ok(PollOutcome::error("阿里云盘已确认登录，但未解析到 Refresh Token，请重试")),
            }
        }
        _ => Ok(PollOutcome::waiting("等待阿里云盘确认…")),
    }
}

fn extract_ali_refresh_token(biz_ext: &str) -> Option<String> {
    let trimmed = biz_ext.trim();
    if trimmed.is_empty() {
        return None;
    }
    let engines = [
        base64::engine::general_purpose::STANDARD,
        base64::engine::general_purpose::STANDARD_NO_PAD,
        base64::engine::general_purpose::URL_SAFE,
    ];
    let mut decoded: Option<Vec<u8>> = None;
    for e in engines.iter() {
        if let Ok(b) = e.decode(trimmed) {
            decoded = Some(b);
            break;
        }
    }
    let bytes = decoded?;
    let text = String::from_utf8_lossy(&bytes);
    let v: Value = serde_json::from_str(&text).ok()?;
    let token = v
        .pointer("/pds_login_result/refreshToken")
        .and_then(|x| x.as_str())
        .or_else(|| v.get("refreshToken").and_then(|x| x.as_str()))
        .or_else(|| v.get("refresh_token").and_then(|x| x.as_str()))
        .unwrap_or("")
        .trim();
    if token.len() >= 16 {
        Some(token.to_string())
    } else {
        None
    }
}

async fn start_baidu(core: &Arc<AppCore>) -> AppResult<QrSession> {
    let url = format!(
        "https://passport.baidu.com/v2/api/getqrcode?lp=pc&qrloginfrom=pc&apiver=v3&tt={}&tpl=netdisk",
        now_millis()
    );
    let v = get_json(core, &url, "https://pan.baidu.com/").await?;
    if v.get("errno").and_then(|x| x.as_i64()).unwrap_or(-1) != 0 {
        return Err(IpcError::new(codes::UPSTREAM_ERROR, "百度网盘二维码获取失败，请重试"));
    }
    let sign = v.get("sign").and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
    let img = v.get("imgurl").and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
    if sign.is_empty() || img.is_empty() {
        return Err(IpcError::new(codes::UPSTREAM_ERROR, "百度网盘返回二维码参数不完整"));
    }
    let img_url = if img.starts_with("http://") || img.starts_with("https://") {
        img.to_string()
    } else if img.starts_with("//") {
        format!("https:{}", img)
    } else {
        format!("https://{}", img)
    };
    let resp = match tokio::time::timeout(HTTP_TIMEOUT, {
        core.strict
            .get(&img_url)
            .header("User-Agent", PC_UA)
            .header("Referer", "https://pan.baidu.com/")
            .send()
    })
    .await
    {
        Ok(Ok(r)) => r,
        Ok(Err(e)) => return Err(http_err(e)),
        Err(_) => return Err(IpcError::new(codes::TIMEOUT, "百度网盘二维码图片下载超时")),
    };
    let status = resp.status().as_u16();
    let mime = resp
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|x| x.to_str().ok())
        .unwrap_or("image/png")
        .split(';')
        .next()
        .unwrap_or("image/png")
        .to_string();
    let bytes = resp.bytes().await.map_err(http_err)?;
    if !(200..300).contains(&status) || bytes.len() < 64 {
        return Err(IpcError::new(codes::UPSTREAM_ERROR, "百度网盘二维码图片下载失败"));
    }
    let data_url = format!(
        "data:{};base64,{}",
        mime,
        base64::engine::general_purpose::STANDARD.encode(&bytes)
    );
    Ok(new_session("baidu", "", &data_url, "", "", "", "", &sign))
}

async fn enrich_baidu(core: &Arc<AppCore>, raw: &str) -> String {
    let mut cookies = parse_cookie_string(raw);
    if !has_cookie(&cookies, "BDUSS") {
        return String::new();
    }
    if !has_cookie(&cookies, "STOKEN") {
        let hdrs = [("Referer", "https://pan.baidu.com/")];
        let _ = fetch_collect(
            core,
            "https://pan.baidu.com/api/loginStatus?clienttype=0&app_id=250528&web=1",
            &hdrs,
            &mut cookies,
            3,
        )
        .await;
        if !has_cookie(&cookies, "STOKEN") {
            let _ = fetch_collect(core, "https://pan.baidu.com/disk/main", &hdrs, &mut cookies, 4).await;
        }
    }
    format_cookies(&cookies)
}

/// Fetch the extra session values (`bdstoken` + `ptoken`) that Baidu's web API
/// issues for a logged-in cookie. The 玩偶哥哥 Cloud_baidu spider needs them in
/// addition to BDUSS/STOKEN to build its session object.
async fn baidu_extra_json(core: &Arc<AppCore>, cookie: &str) -> String {
    let url = "https://pan.baidu.com/api/gettemplatevariable?fields=%5B%22bdstoken%22%2C%22token%22%2C%22uk%22%2C%22username%22%5D&clienttype=0&app_id=250528&web=1";
    let rb = core
        .strict
        .get(url)
        .header("User-Agent", PC_UA)
        .header("Referer", "https://pan.baidu.com/")
        .header("Cookie", cookie);
    let text = match tokio::time::timeout(HTTP_TIMEOUT, rb.send()).await {
        Ok(Ok(r)) => match r.text().await {
            Ok(t) => t,
            Err(_) => return String::new(),
        },
        _ => return String::new(),
    };
    let Ok(v) = parse_json_loose(&text) else {
        return String::new();
    };
    let bdstoken = v.get("bdstoken").and_then(|x| x.as_str()).unwrap_or("").trim();
    let ptoken = v.get("token").and_then(|x| x.as_str()).unwrap_or("").trim();
    if bdstoken.is_empty() && ptoken.is_empty() {
        String::new()
    } else {
        json!({ "bdstoken": bdstoken, "ptoken": ptoken }).to_string()
    }
}

async fn poll_baidu(core: &Arc<AppCore>, s: &QrSession) -> AppResult<PollOutcome> {
    let now = now_millis();
    let url = format!(
        "https://passport.baidu.com/channel/unicast?channel_id={}&tpl=netdisk&apiver=v3&tt={}&_={}",
        urlenc(&s.sign),
        now,
        now
    );
    let rb = core
        .strict
        .get(&url)
        .header("User-Agent", PC_UA)
        .header("Referer", "https://pan.baidu.com/");
    let text = match tokio::time::timeout(Duration::from_secs(13), rb.send()).await {
        Ok(Ok(r)) => match r.text().await {
            Ok(t) => t,
            Err(_) => return Ok(PollOutcome::waiting("等待百度网盘 App 扫码确认…")),
        },
        Ok(Err(_)) => return Ok(PollOutcome::waiting("等待百度网盘 App 扫码确认…")),
        Err(_) => return Ok(PollOutcome::waiting("等待百度网盘 App 扫码确认…")),
    };
    let t = text.trim();
    if t.is_empty() {
        return Ok(PollOutcome::waiting("等待百度网盘扫码确认…"));
    }
    let (Some(a), Some(b)) = (t.find('{'), t.rfind('}')) else {
        return Ok(PollOutcome::waiting("等待百度网盘扫码确认…"));
    };
    let Ok(obj) = serde_json::from_str::<Value>(&t[a..=b]) else {
        return Ok(PollOutcome::waiting("等待百度网盘扫码确认…"));
    };
    let errno = obj.get("errno").and_then(|x| x.as_i64()).unwrap_or(1);
    if errno == 1 {
        return Ok(PollOutcome::waiting("等待百度网盘扫码确认…"));
    }
    if errno != 0 {
        return Ok(PollOutcome::expired("百度二维码已过期，请点刷新"));
    }
    let cv = obj.get("channel_v").and_then(|x| x.as_str()).unwrap_or("").trim();
    if cv.is_empty() {
        return Ok(PollOutcome::waiting("等待百度网盘确认…"));
    }
    let Ok(vobj) = serde_json::from_str::<Value>(cv) else {
        return Ok(PollOutcome::waiting("等待百度网盘确认…"));
    };
    match vobj.get("status").and_then(|x| x.as_i64()).unwrap_or(-1) {
        1 => Ok(PollOutcome::scanned("已扫码，请在百度网盘 / 百度 App 点「确认登录」")),
        2 => Ok(PollOutcome::expired("百度二维码已过期或取消，请点刷新")),
        0 => {
            let bdussd = vobj.get("v").and_then(|x| x.as_str()).unwrap_or("").trim().to_string();
            if bdussd.is_empty() {
                return Ok(PollOutcome::waiting("等待百度网盘确认…"));
            }
            let exchange = format!(
                "https://passport.baidu.com/v3/login/main/qrbdusslogin?v={}&bduss={}&u={}&loginVersion=v4&qrcode=1&tpl=netdisk&apiver=v3",
                now_millis(),
                urlenc(&bdussd),
                urlenc("https://pan.baidu.com/disk/main"),
            );
            let mut cookies = HashMap::new();
            let hdrs = [("Referer", "https://pan.baidu.com/")];
            fetch_collect(core, &exchange, &hdrs, &mut cookies, 6).await?;
            let merged = enrich_baidu(core, &format_cookies(&cookies)).await;
            if merged.is_empty() {
                return Ok(PollOutcome::error("百度已确认登录但未获取到 BDUSS，请重试或改用手动粘贴 Cookie"));
            }
            let extra = baidu_extra_json(core, &merged).await;
            Ok(PollOutcome::confirmed(merged, &extra, "百度网盘已登录"))
        }
        _ => Ok(PollOutcome::waiting("等待百度网盘确认…")),
    }
}

fn new_session(
    provider: &str,
    qr_content: &str,
    qr_image: &str,
    token: &str,
    request_id: &str,
    ck: &str,
    t: &str,
    sign: &str,
) -> QrSession {
    QrSession {
        id: uuid::Uuid::new_v4().simple().to_string(),
        provider: provider.to_string(),
        qr_content: qr_content.to_string(),
        qr_image: qr_image.to_string(),
        token: token.to_string(),
        request_id: request_id.to_string(),
        ck: ck.to_string(),
        t: t.to_string(),
        sign: sign.to_string(),
        created: Instant::now(),
    }
}

struct PollOutcome {
    state: &'static str,
    message: String,
    credential: String,
    extra: String,
    label: String,
}

impl PollOutcome {
    fn waiting(msg: &str) -> Self {
        Self { state: "waiting", message: msg.into(), credential: String::new(), extra: String::new(), label: String::new() }
    }
    fn scanned(msg: &str) -> Self {
        Self { state: "scanned", message: msg.into(), credential: String::new(), extra: String::new(), label: String::new() }
    }
    fn expired(msg: &str) -> Self {
        Self { state: "expired", message: msg.into(), credential: String::new(), extra: String::new(), label: String::new() }
    }
    fn error(msg: &str) -> Self {
        Self { state: "expired", message: msg.into(), credential: String::new(), extra: String::new(), label: String::new() }
    }
    fn confirmed(credential: String, extra: &str, label: &str) -> Self {
        Self { state: "confirmed", message: label.into(), credential, extra: extra.into(), label: label.into() }
    }
}

fn now_millis() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

// ---------------------------------------------------------------------------
// Tauri commands
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn pan_provider_list(core: State<'_, Arc<AppCore>>) -> Resp<Vec<PanProviderStatus>> {
    Resp::ok(statuses(core.inner()))
}

#[tauri::command]
pub async fn pan_qr_start(core: State<'_, Arc<AppCore>>, provider: String) -> Result<Resp<PanQrStart>, IpcError> {
    let core = core.inner().clone();
    Ok(crate::error::normalize_result(async {
        let p = provider.trim().to_ascii_lowercase();
        let s = match p.as_str() {
            "quark" => start_quark(&core).await?,
            "uc" => start_uc(&core).await?,
            "ali" => start_ali(&core).await?,
            "baidu" => start_baidu(&core).await?,
            _ => return Err(IpcError::new(codes::BAD_REQUEST, "不支持的网盘类型")),
        };
        let out = PanQrStart {
            session_id: s.id.clone(),
            provider: s.provider.clone(),
            qr_content: s.qr_content.clone(),
            qr_image: s.qr_image.clone(),
            message: "请使用手机 App 扫码并确认登录".to_string(),
        };
        put_session(s);
        Ok(out)
    }
    .await))
}

#[tauri::command]
pub async fn pan_qr_poll(core: State<'_, Arc<AppCore>>, session_id: String) -> Result<Resp<PanQrPoll>, IpcError> {
    let core = core.inner().clone();
    Ok(crate::error::normalize_result(async {
        let Some(s) = get_session(&session_id) else {
            return Ok(PanQrPoll {
                state: "expired".into(),
                message: "二维码会话已过期，请重新获取".into(),
                provider: String::new(),
                providers: statuses(&core),
            });
        };
        let outcome: AppResult<PollOutcome> = match s.provider.as_str() {
            "quark" => poll_quark(&core, &s).await,
            "uc" => poll_uc(&core, &s).await,
            "ali" => poll_ali(&core, &s).await,
            "baidu" => poll_baidu(&core, &s).await,
            _ => Err(IpcError::new(codes::BAD_REQUEST, "不支持的网盘类型")),
        };
        let outcome = match outcome {
            Ok(o) => o,
            Err(e) => {
                // Transient upstream/network failures keep the QR alive so the next poll can retry.
                if e.code == codes::TIMEOUT || e.code == codes::NETWORK_ERROR {
                    PollOutcome::waiting(&e.message)
                } else {
                    PollOutcome::error(&e.message)
                }
            }
        };
        if outcome.state == "confirmed" {
            save_account(&core, &s.provider, &outcome.credential, &outcome.extra, &outcome.label)?;
            sessions().lock().unwrap().remove(&session_id);
            notify_changed(&core).await;
        }
        Ok(PanQrPoll {
            state: outcome.state.to_string(),
            message: outcome.message,
            provider: s.provider.clone(),
            providers: statuses(&core),
        })
    }
    .await))
}

#[tauri::command]
pub fn pan_qr_cancel(session_id: String) -> Resp<Value> {
    sessions().lock().unwrap().remove(&session_id);
    Resp::ok(json!({ "cancelled": true }))
}

#[tauri::command]
pub async fn pan_logout(core: State<'_, Arc<AppCore>>, provider: String) -> Result<Resp<Vec<PanProviderStatus>>, IpcError> {
    let core = core.inner().clone();
    let _ = delete_account(&core, &provider.trim().to_ascii_lowercase());
    notify_changed(&core).await;
    Ok(Resp::ok(statuses(&core)))
}

#[tauri::command]
pub async fn pan_save_cookie(
    core: State<'_, Arc<AppCore>>,
    provider: String,
    cookie: String,
) -> Result<Resp<Vec<PanProviderStatus>>, IpcError> {
    let core = core.inner().clone();
    Ok(crate::error::normalize_result(async {
        let p = provider.trim().to_ascii_lowercase();
        let raw = cookie.trim();
        if raw.is_empty() {
            return Err(IpcError::new(codes::BAD_REQUEST, "Cookie 不能为空"));
        }
        let (cred, extra, label) = match p.as_str() {
            "quark" => {
                let c = enrich_quark(&core, raw).await;
                if c.is_empty() {
                    return Err(IpcError::new(
                        codes::BAD_REQUEST,
                        "夸克 Cookie 不完整：需要包含 __pus / __puus / __uid（请从已登录的 pan.quark.cn 请求头复制完整 Cookie）",
                    ));
                }
                (c, String::new(), "夸克网盘")
            }
            "uc" => {
                let c = enrich_uc(&core, raw).await;
                if c.is_empty() {
                    return Err(IpcError::new(
                        codes::BAD_REQUEST,
                        "UC Cookie 不完整：需要包含 __pus / __puus / __uid",
                    ));
                }
                (c, String::new(), "UC 网盘")
            }
            "baidu" => {
                let c = raw.to_string();
                if !c.contains("BDUSS=") {
                    return Err(IpcError::new(codes::BAD_REQUEST, "百度 Cookie 至少需要包含 BDUSS"));
                }
                let c = enrich_baidu(&core, &c).await;
                let c = if c.is_empty() { raw.to_string() } else { c };
                let ex = baidu_extra_json(&core, &c).await;
                (c, ex, "百度网盘")
            }
            "ali" => {
                if raw.len() != 32 {
                    return Err(IpcError::new(codes::BAD_REQUEST, "阿里云盘 token 应为 32 位 refresh_token"));
                }
                (raw.to_string(), String::new(), "阿里云盘")
            }
            _ => return Err(IpcError::new(codes::BAD_REQUEST, "不支持的网盘类型")),
        };
        save_account(&core, &p, &cred, &extra, &label)?;
        notify_changed(&core).await;
        Ok(statuses(&core))
    }
    .await))
}
