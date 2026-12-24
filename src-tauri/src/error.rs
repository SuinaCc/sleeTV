use serde::Serialize;
use serde_json::Value;

/// Unified IPC envelope: `{ code, message, data }` (code 0 = success).
#[derive(Serialize, Clone, Debug)]
pub struct Resp<T: Serialize> {
    pub code: u32,
    pub message: String,
    pub data: Option<T>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub meta: Option<Value>,
}

impl<T: Serialize> Resp<T> {
    pub fn ok(data: T) -> Self {
        Self { code: 0, message: "ok".into(), data: Some(data), meta: None }
    }
    pub fn fail(code: u32, message: impl Into<String>) -> Self {
        Self { code, message: message.into(), data: None, meta: None }
    }
    pub fn fail_meta(code: u32, message: impl Into<String>, meta: Value) -> Self {
        Self { code, message: message.into(), data: None, meta: Some(meta) }
    }
}

/// Error codes follow docs/03 §4.1.
pub mod codes {
    // 1000-1999 config / params / compliance
    pub const BAD_REQUEST: u32 = 1001;
    pub const SITE_UNAVAILABLE: u32 = 1002;
    pub const SITE_ANDROID_ONLY: u32 = 1003;
    pub const COMPLIANCE_REQUIRED: u32 = 1004;
    pub const DUPLICATE_NAME: u32 = 1005;
    pub const CANCELLED: u32 = 1006;
    pub const INVALID_PARAM: u32 = 1007;
    pub const NOT_FOUND: u32 = 1008;
    pub const TLS_RISK_ACK_REQUIRED: u32 = 1009;
    pub const BLOCKED_TARGET: u32 = 1010;
    // 2000-2999 network / upstream
    pub const TIMEOUT: u32 = 2001;
    pub const FORBIDDEN_TARGET: u32 = 2002;
    pub const HTTP_ERROR: u32 = 2003;
    pub const NETWORK_ERROR: u32 = 2004;
    pub const LIVE_SOURCE_INVALID: u32 = 2005;
    pub const UPSTREAM_ERROR: u32 = 2006;
    // 3000-3999 data parsing
    pub const PARSE_ERROR: u32 = 3001;
    pub const PLAY_URL_UNKNOWN: u32 = 3002;
    pub const PLAYLIST_INVALID: u32 = 3003;
    // 4000-4999 local storage
    pub const DB_ERROR: u32 = 4001;
    pub const CACHE_ERROR: u32 = 4002;
    // 5000-5999 player / system
    pub const PLAYER_PATH_INVALID: u32 = 5001;
    pub const PLAYER_TEMPLATE_INVALID: u32 = 5002;
    pub const PLAYER_LAUNCH_DENIED: u32 = 5003;
    pub const WEBVIEW_OUTDATED: u32 = 5004;
    pub const PROXY_FAILED: u32 = 5005;
}

#[derive(Debug, Clone, Serialize)]
pub struct IpcError {
    pub code: u32,
    pub message: String,
    pub meta: Option<Value>,
}

impl IpcError {
    pub fn new(code: u32, message: impl Into<String>) -> Self {
        Self { code, message: message.into(), meta: None }
    }
    pub fn with_meta(code: u32, message: impl Into<String>, meta: Value) -> Self {
        Self { code, message: message.into(), meta: Some(meta) }
    }
    pub fn into_resp<T: Serialize>(self) -> Resp<T> {
        Resp { code: self.code, message: self.message, data: None, meta: self.meta }
    }
}

pub fn normalize_result<T: Serialize>(r: Result<T, IpcError>) -> Resp<T> {
    match r {
        Ok(v) => Resp::ok(v),
        Err(e) => e.into_resp(),
    }
}

pub type AppResult<T> = Result<T, IpcError>;
