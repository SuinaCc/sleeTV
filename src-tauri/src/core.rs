use crate::db;
use crate::error::{codes, AppResult, IpcError};
use crate::model::*;
use crate::proxy::ProxyState;
use crate::util::now_ts;
use rusqlite::Connection;
use serde::Serialize;
use serde_json::json;
use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};

#[derive(Clone)]
pub struct CachedCatalogPage {
    pub items: Vec<MediaItem>,
    pub total: u64,
    pub page_count: u32,
    pub has_more: bool,
}

pub struct Caches {
    pub categories: HashMap<i64, (Instant, Vec<Category>)>,
    pub catalog_pages: HashMap<(i64, String, u32), (Instant, CachedCatalogPage)>,
    pub search_results: HashMap<(i64, String, u32), (Instant, Vec<MediaItem>)>,
    pub details: HashMap<(i64, String), (Instant, Detail)>,
    /// Per-(site, key) single-flight locks so concurrent `vod_detail` calls (card prefetch
    /// racing a click, remembered-source restore, retries) share one spider invocation
    /// instead of serializing inside the plugin runtime.
    pub detail_locks: HashMap<(i64, String), Arc<tokio::sync::Mutex<()>>>,
    pub cancelled: HashSet<String>,
}

impl Caches {
    pub fn new() -> Self {
        Self {
            categories: HashMap::new(),
            catalog_pages: HashMap::new(),
            search_results: HashMap::new(),
            details: HashMap::new(),
            detail_locks: HashMap::new(),
            cancelled: HashSet::new(),
        }
    }
    pub fn is_cancelled(&self, request_id: &str) -> bool {
        !request_id.is_empty() && self.cancelled.contains(request_id)
    }
    pub fn clear_cancelled(&mut self, request_id: &str) {
        self.cancelled.remove(request_id);
    }
}

pub struct AppCore {
    pub db: Mutex<Connection>,
    pub dir: PathBuf,
    pub strict: reqwest::Client,
    pub insecure: reqwest::Client,
    pub app: OnceLock<AppHandle>,
    pub proxy: ProxyState,
    pub caches: Mutex<Caches>,
    pub session: Mutex<SessionInfo>,
    pub poster_sem: tokio::sync::Semaphore,
    pub search_sem: tokio::sync::Semaphore,
    pub api_sem: tokio::sync::Semaphore,
    /// Caps concurrent Node.js host processes so a catalog burst cannot thrash the CPU.
    pub node_sem: tokio::sync::Semaphore,
}

fn make_client(insecure: bool) -> reqwest::Client {
    let mut b = reqwest::Client::builder()
        .connect_timeout(Duration::from_secs(3))
        .redirect(reqwest::redirect::Policy::none())
        .pool_max_idle_per_host(8)
        .tcp_keepalive(Duration::from_secs(30));
    if insecure {
        b = b.danger_accept_invalid_certs(true).danger_accept_invalid_hostnames(true);
    }
    b.build().unwrap_or_else(|_| reqwest::Client::new())
}

impl AppCore {
    pub fn initialize(dir: PathBuf) -> Result<Arc<Self>, String> {
        std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        std::fs::create_dir_all(dir.join("posters")).map_err(|e| e.to_string())?;
        std::fs::create_dir_all(dir.join("logs")).map_err(|e| e.to_string())?;
        std::fs::create_dir_all(dir.join("detail-cache")).map_err(|e| e.to_string())?;
        let conn = db::open_db(&dir)?;

        // --- session marker / crash recovery (PRD 5.6.4) ---
        let marker_path = dir.join("session.json");
        let mut recovered = false;
        let mut last_page = String::new();
        if let Ok(text) = std::fs::read_to_string(&marker_path) {
            if let Ok(v) = serde_json::from_str::<serde_json::Value>(&text) {
                let clean = v.get("clean_exit").and_then(|x| x.as_bool()).unwrap_or(false);
                last_page = v.get("last_page").and_then(|x| x.as_str()).unwrap_or("").to_string();
                if !clean {
                    recovered = true;
                }
            }
        }
        let session_id = uuid::Uuid::new_v4().to_string();
        let started_at = now_ts();
        let info = SessionInfo {
            session_id: session_id.clone(),
            recovered_from_crash: recovered,
            last_page: last_page.clone(),
            started_at,
            version: env!("CARGO_PKG_VERSION").to_string(),
        };
        let marker = json!({
            "session_id": session_id,
            "started_at": started_at,
            "clean_exit": false,
            "last_page": last_page,
        });
        let _ = std::fs::write(&marker_path, marker.to_string());

        let has_source = db::list_sources(&conn).iter().any(|s| s.enabled);
        db::track_event(
            &conn,
            "app_session_start",
            "",
            "",
            &json!({
                "session_id": session_id,
                "has_config_source": has_source,
                "previous_clean_exit": !recovered,
                "os_version": os_version_string(),
            }),
        );
        if recovered {
            db::track_event(
                &conn,
                "crash_recovery",
                "",
                "",
                &json!({ "session_id": session_id, "recovered_from_crash": true, "last_known_page": last_page, "recovery_action": "prompt" }),
            );
        }

        Ok(Arc::new(Self {
            db: Mutex::new(conn),
            dir,
            strict: make_client(false),
            insecure: make_client(true),
            app: OnceLock::new(),
            proxy: ProxyState::new(),
            caches: Mutex::new(Caches::new()),
            session: Mutex::new(info),
            poster_sem: tokio::sync::Semaphore::new(8),
            // Search fans out to every enabled site at once; a low cap made the
            // tail sites wait for a permit before even starting.
            search_sem: tokio::sync::Semaphore::new(24),
            api_sem: tokio::sync::Semaphore::new(8),
            node_sem: tokio::sync::Semaphore::new(16),
        }))
    }

    pub fn emit(&self, event: &str, payload: impl Serialize + Clone) {
        if let Some(app) = self.app.get() {
            let _ = app.emit(event, payload);
        }
    }

    pub fn track(&self, event: &str, source_hash: &str, site_hash: &str, params: serde_json::Value) {
        let conn = self.db.lock().unwrap();
        db::track_event(&conn, event, source_hash, site_hash, &params);
    }

    pub fn posters_dir(&self) -> PathBuf {
        self.dir.join("posters")
    }

    /// Lazily bind the loopback proxy (127.0.0.1 + random port + random token).
    pub async fn ensure_proxy(self: &Arc<Self>) -> AppResult<u16> {
        crate::proxy::ensure_proxy(self)
    }

    pub fn mark_last_page(&self, page: &str) {
        let marker_path = self.dir.join("session.json");
        let info = self.session.lock().unwrap().clone();
        let marker = json!({
            "session_id": info.session_id,
            "started_at": info.started_at,
            "clean_exit": false,
            "last_page": page,
        });
        let _ = std::fs::write(marker_path, marker.to_string());
    }

    pub fn clean_exit(&self) {
        let marker_path = self.dir.join("session.json");
        let info = self.session.lock().unwrap().clone();
        let marker = json!({
            "session_id": info.session_id,
            "started_at": info.started_at,
            "clean_exit": true,
            "last_page": String::new(),
        });
        let _ = std::fs::write(marker_path, marker.to_string());
        let conn = self.db.lock().unwrap();
        db::track_event(&conn, "session_clean_exit", "", "", &json!({ "session_id": info.session_id, "clean_exit_flag": true }));
    }
}

pub fn os_version_string() -> String {
    let build = std::env::var("OS").ok();
    let _ = build;
    // Prefer the Windows registry-free approach: env vars are not reliable, so use `cmd /c ver`.
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        if let Ok(out) = std::process::Command::new("cmd").args(["/C", "ver"]).creation_flags(0x08000000).output() {
            let s = String::from_utf8_lossy(&out.stdout).trim().to_string();
            if !s.is_empty() {
                return s;
            }
        }
    }
    format!("{}-{}", std::env::consts::OS, std::env::consts::ARCH)
}

pub fn webview2_version_string() -> String {
    #[cfg(target_os = "windows")]
    {
        let keys = [
            r"SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}",
            r"SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}",
        ];
        use std::os::windows::process::CommandExt;
        for k in keys {
            // CREATE_NO_WINDOW: probing the registry must never flash a console window.
            if let Ok(out) = std::process::Command::new("reg")
                .args(["query", &format!("HKLM\\{}", k), "/v", "pv"])
                .creation_flags(0x08000000)
                .output()
            {
                let text = String::from_utf8_lossy(&out.stdout);
                if let Some(line) = text.lines().find(|l| l.contains("pv")) {
                    if let Some(v) = line.split_whitespace().last() {
                        return v.to_string();
                    }
                }
            }
        }
        "未检测到（请确认已安装 WebView2 Runtime）".to_string()
    }
    #[cfg(not(target_os = "windows"))]
    {
        "N/A".to_string()
    }
}

pub fn ensure_compliance(core: &AppCore) -> AppResult<()> {
    let conn = core.db.lock().unwrap();
    if db::compliance_confirmed(&conn) {
        Ok(())
    } else {
        Err(IpcError::new(codes::COMPLIANCE_REQUIRED, "请先阅读并确认合规与免责声明"))
    }
}
