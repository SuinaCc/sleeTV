//! Spider Runtime adapter + TVBox Spider helpers.
//!
//! Guarded TVBox Spider plugins (`csp_*Guard`) ship an encrypted dex plus an
//! AArch64 native decryptor. sleeTV runs them with its built-in **Guard Runtime**:
//! a small local JVM sidecar (`guard-runtime/`, embedded in the exe) that
//!   * decrypts the guard payload by emulating the original native decryptor
//!     with unidbg/Unicorn,
//!   * translates the decrypted dex to JVM bytecode and runs the real Spider
//!     classes against a minimal Android/CatVod shim,
//!   * exposes the same JSON-lines TCP protocol the earlier Android host used
//!     (`ping` / `load_plugin` / `invoke` / ...), so the rest of this module
//!     (plugin download/cache, TVBox JSON mapping, player resolution) is shared.
//!
//! No Android emulator, no third-party runtime, no Android UI.

use crate::adapters::{self, SiteCtx};
use crate::core::AppCore;
use crate::db;
use crate::error::{codes, AppResult, IpcError};
use crate::model::*;
use crate::net::{self, Zone};
use crate::scheduler::{self, PriorityCell, SchedKind};
use crate::util::*;
use base64::Engine as _;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Child, Stdio};
use std::sync::{Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpStream;

/// Embedded Guard Runtime distribution (jlink JRE + guard-host.jar + libs), built
/// by `python guard-runtime/tools/build_runtime.py`.
const GUARD_RUNTIME_ZIP: &[u8] = include_bytes!("../resources/guard-runtime.zip");
pub const DEFAULT_HOST_PORT: u16 = 17980;
const HOST_LOG_MAX_BYTES: u64 = 2 * 1024 * 1024;

/// Jar ids that the current host process has loaded (host keeps loaders in memory).
fn loaded_jars() -> &'static Mutex<HashSet<String>> {
    static LOADED: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    LOADED.get_or_init(|| Mutex::new(HashSet::new()))
}

// ---------------------------------------------------------------------------
// Site runtime classification
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SiteRuntime {
    /// Maccms JSON API (existing path).
    Maccms,
    /// CatVod Java/DEX Spider executed by the built-in Guard Runtime (JVM sidecar).
    JavaSpider,
    /// drpy/drpy2 JS spider executed by the Node JS runtime.
    JsSpider,
    /// Declared but no runtime can execute it (Python/JAR/type 0 rules etc.).
    Unsupported(String),
}

pub fn runtime_of(ctx: &SiteCtx) -> SiteRuntime {
    let api = ctx.api_url.trim();
    let lower_path = api.split(['?', '#']).next().unwrap_or("").to_ascii_lowercase();
    if api.starts_with("csp_") || api.starts_with("spider_") || api.starts_with("cls_") {
        return SiteRuntime::JavaSpider;
    }
    let is_http = api.starts_with("http://") || api.starts_with("https://");
    if is_http {
        if lower_path.ends_with(".js") {
            return SiteRuntime::JsSpider;
        }
        if lower_path.ends_with(".py") || lower_path.ends_with(".jar") {
            return SiteRuntime::Unsupported("依赖 Python/JAR 插件（暂不支持）".into());
        }
        let has_plugin_decl = !ctx.spider.trim().is_empty() || !ctx.jar.trim().is_empty();
        if has_plugin_decl && !looks_like_json_api(&lower_path) {
            // Site declares its own jar/spider; TVBox treats it as a spider whose class comes from `api`.
            if api.contains('.') && !api.contains('/') {
                return SiteRuntime::JavaSpider;
            }
        }
        return SiteRuntime::Maccms;
    }
    if !ctx.jar.trim().is_empty() || !ctx.spider.trim().is_empty() {
        return SiteRuntime::JavaSpider;
    }
    SiteRuntime::Unsupported("不支持的站点类型（缺少可执行的 api）".into())
}

fn looks_like_json_api(path: &str) -> bool {
    path.contains("provide/vod")
        || path.contains("api.php")
        || path.contains("/api/")
        || path.ends_with(".json")
        || path.ends_with("/")
}

/// `csp_XxxGuard` / `spider_Xxx` / `cls_Xxx` -> `com.github.catvod.spider.Xxx`.
pub fn resolve_class_name(api: &str) -> String {
    let mut name = api.trim();
    for p in ["csp_", "spider_", "cls_"] {
        if let Some(rest) = name.strip_prefix(p) {
            name = rest;
            break;
        }
    }
    if name.contains('.') {
        name.to_string()
    } else {
        format!("com.github.catvod.spider.{}", name)
    }
}

// ---------------------------------------------------------------------------
// Settings / host target
// ---------------------------------------------------------------------------

fn setting_str(core: &Arc<AppCore>, key: &str, default: &str) -> String {
    let conn = core.db.lock().unwrap();
    db::get_setting_str(&conn, key, default)
}

fn setting_bool(core: &Arc<AppCore>, key: &str, default: bool) -> bool {
    let conn = core.db.lock().unwrap();
    db::get_setting_bool(&conn, key, default)
}

fn host_port(core: &Arc<AppCore>) -> u16 {
    let conn = core.db.lock().unwrap();
    let v = db::get_setting_i64(&conn, "spider_host_port", DEFAULT_HOST_PORT as i64);
    if (1024..=65535).contains(&v) {
        v as u16
    } else {
        DEFAULT_HOST_PORT
    }
}

fn host_token(core: &Arc<AppCore>) -> String {
    {
        let conn = core.db.lock().unwrap();
        let cur = db::get_setting_str(&conn, "spider_host_token", "");
        if cur.len() >= 8 {
            return cur;
        }
        let tok = format!("st{}", uuid::Uuid::new_v4().simple());
        let _ = db::set_setting_raw(&conn, "spider_host_token", &json!(tok).to_string());
        tok
    }
}

// ---------------------------------------------------------------------------
// Guard Runtime layout / embedded bundle
// ---------------------------------------------------------------------------

fn guard_runtime_dir(core: &Arc<AppCore>) -> PathBuf {
    core.dir.join("guard-runtime")
}

fn guard_runtime_cache_dir(core: &Arc<AppCore>) -> PathBuf {
    core.dir.join("guard-runtime-cache")
}

fn guard_java(dir: &Path) -> PathBuf {
    dir.join("jre").join("bin").join("java.exe")
}

/// Content fingerprint of the embedded runtime bundle; when it changes the
/// extracted copy under `<app data>/guard-runtime` is refreshed on next start.
fn runtime_fingerprint() -> &'static str {
    static FP: OnceLock<String> = OnceLock::new();
    FP.get_or_init(|| format!("{}-{}", GUARD_RUNTIME_ZIP.len(), md5_hex(GUARD_RUNTIME_ZIP)))
}

fn dir_size(dir: &Path) -> u64 {
    let mut total = 0u64;
    if let Ok(rd) = std::fs::read_dir(dir) {
        for e in rd.flatten() {
            let p = e.path();
            if p.is_dir() {
                total += dir_size(&p);
            } else if let Ok(m) = e.metadata() {
                total += m.len();
            }
        }
    }
    total
}

fn zip_u16(d: &[u8], o: usize) -> u16 {
    u16::from_le_bytes([d[o], d[o + 1]])
}

fn zip_u32(d: &[u8], o: usize) -> u32 {
    u32::from_le_bytes([d[o], d[o + 1], d[o + 2], d[o + 3]])
}

/// Minimal ZIP (deflate/store) extractor for the embedded runtime bundle; avoids
/// pulling a full zip crate into the release build.
fn zip_extract_all(data: &[u8], dest: &Path) -> Result<(), String> {
    if data.len() < 22 {
        return Err("zip 数据过短".into());
    }
    let mut eocd = None;
    let lowest = data.len().saturating_sub(22 + 65535);
    let mut i = data.len() - 22;
    loop {
        if data[i] == 0x50 && data[i + 1] == 0x4b && data[i + 2] == 0x05 && data[i + 3] == 0x06 {
            eocd = Some(i);
            break;
        }
        if i == lowest {
            break;
        }
        i -= 1;
    }
    let e = eocd.ok_or_else(|| "找不到 ZIP 目录结尾".to_string())?;
    let count = zip_u16(data, e + 10) as usize;
    let mut off = zip_u32(data, e + 16) as usize;
    for _ in 0..count {
        if off + 46 > data.len() || zip_u32(data, off) != 0x0201_4b50 {
            return Err("ZIP 中央目录损坏".into());
        }
        let method = zip_u16(data, off + 10);
        let comp_size = zip_u32(data, off + 20) as usize;
        let name_len = zip_u16(data, off + 28) as usize;
        let extra_len = zip_u16(data, off + 30) as usize;
        let comment_len = zip_u16(data, off + 32) as usize;
        let local_off = zip_u32(data, off + 42) as usize;
        let name_end = off + 46 + name_len;
        if name_end > data.len() {
            return Err("ZIP 条目名越界".into());
        }
        let name = String::from_utf8_lossy(&data[off + 46..name_end]).replace('\\', "/");
        off = name_end + extra_len + comment_len;
        if name.ends_with('/') || name.is_empty() {
            continue;
        }
        if name.starts_with('/') || name.split('/').any(|seg| seg == ".." || seg.is_empty()) {
            continue;
        }
        if local_off + 30 > data.len() || zip_u32(data, local_off) != 0x0403_4b50 {
            return Err(format!("ZIP 本地头损坏: {}", name));
        }
        let l_name = zip_u16(data, local_off + 26) as usize;
        let l_extra = zip_u16(data, local_off + 28) as usize;
        let dstart = local_off + 30 + l_name + l_extra;
        let dend = dstart + comp_size;
        if dend > data.len() {
            return Err(format!("ZIP 条目被截断: {}", name));
        }
        let bytes: Vec<u8> = match method {
            0 => data[dstart..dend].to_vec(),
            8 => {
                let mut dec = flate2::read::DeflateDecoder::new(&data[dstart..dend]);
                let mut out = Vec::new();
                dec.read_to_end(&mut out)
                    .map_err(|e| format!("解压 {} 失败: {}", name, e))?;
                out
            }
            m => return Err(format!("不支持的 ZIP 压缩方式 {} ({})", m, name)),
        };
        let out_path = dest.join(&name);
        if let Some(parent) = out_path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        std::fs::write(&out_path, bytes).map_err(|e| format!("写入 {} 失败: {}", name, e))?;
    }
    Ok(())
}

/// Extracts the embedded Guard Runtime on first use (or after an update).
fn ensure_guard_runtime_extracted(core: &Arc<AppCore>) -> AppResult<PathBuf> {
    ensure_guard_runtime_extracted_at(&guard_runtime_dir(core))
}

fn ensure_guard_runtime_extracted_at(dir: &Path) -> AppResult<PathBuf> {
    let dir = dir.to_path_buf();
    let marker = dir.join(".version");
    let want = runtime_fingerprint();
    let java = guard_java(&dir);
    let fresh = java.is_file()
        && std::fs::read_to_string(&marker)
            .map(|s| s.trim() == want)
            .unwrap_or(false);
    if fresh {
        return Ok(dir);
    }
    let fail = |m: String| IpcError::new(codes::CACHE_ERROR, format!("解包内置 Guard 运行库失败：{}", m));
    if dir.exists() {
        let _ = std::fs::remove_dir_all(&dir);
    }
    std::fs::create_dir_all(&dir).map_err(|e| fail(e.to_string()))?;
    zip_extract_all(GUARD_RUNTIME_ZIP, &dir).map_err(fail)?;
    if !java.is_file() {
        return Err(fail("运行库中缺少 jre/bin/java.exe".into()));
    }
    std::fs::write(&marker, want).map_err(|e| fail(e.to_string()))?;
    Ok(dir)
}

fn guard_child() -> &'static Mutex<Option<Child>> {
    static CHILD: OnceLock<Mutex<Option<Child>>> = OnceLock::new();
    CHILD.get_or_init(|| Mutex::new(None))
}

fn tail_file(path: &Path, max: usize) -> String {
    let Ok(mut f) = std::fs::File::open(path) else {
        return String::new();
    };
    let len = f.metadata().map(|m| m.len()).unwrap_or(0);
    if len > max as u64 {
        use std::io::Seek;
        let _ = f.seek(std::io::SeekFrom::End(-(max as i64)));
    }
    let mut s = String::new();
    let _ = f.read_to_string(&mut s);
    s
}

fn spawn_guard_host(core: &Arc<AppCore>, dir: &Path, port: u16, token: &str) -> AppResult<()> {
    if let Some(mut old) = guard_child().lock().unwrap().take() {
        let _ = old.kill();
        let _ = old.wait();
    }
    let cache = guard_runtime_cache_dir(core);
    std::fs::create_dir_all(&cache)
        .map_err(|e| IpcError::new(codes::CACHE_ERROR, format!("无法创建 Guard 运行时缓存目录：{}", e)))?;
    let log_path = cache.join("guard-host.log");
    if std::fs::metadata(&log_path).map(|m| m.len() > HOST_LOG_MAX_BYTES).unwrap_or(false) {
        let _ = std::fs::write(&log_path, b"");
    }
    let log = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&log_path)
        .map_err(|e| IpcError::new(codes::CACHE_ERROR, format!("无法写入 Guard 运行时日志：{}", e)))?;
    let log2 = log
        .try_clone()
        .map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
    let host_jar = dir.join("guard-host.jar");
    let cp = format!(
        "{};{};{}",
        host_jar.display(),
        dir.join("lib").join("*").display(),
        dir.join("lib").join("d2j").join("*").display()
    );
    let mut cmd = std::process::Command::new(guard_java(dir));
    cmd.arg("-noverify")
        .arg("-Xmx640m")
        // Lets SunJCE (bootstrap loader) resolve the PKCS7 padding alias Spis
        // registered by Pkcs7CompatProvider; see that class for details. Only the
        // tiny compat jar goes on the boot path so GuardHost keeps seeing -cp libs.
        .arg(format!("-Xbootclasspath/a:{}", dir.join("pkcs7-compat.jar").display()))
        .arg("-Dfile.encoding=UTF-8")
        .arg("-cp")
        .arg(cp)
        .arg("com.sleettv.guardhost.GuardHost")
        .arg("--port")
        .arg(port.to_string())
        .arg("--token")
        .arg(token)
        .arg("--cache")
        .arg(&cache)
        .stdin(Stdio::null())
        .stdout(Stdio::from(log))
        .stderr(Stdio::from(log2));
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
    }
    let child = cmd.spawn().map_err(|e| {
        IpcError::new(
            codes::SITE_UNAVAILABLE,
            format!("无法启动内置 Guard 运行时（JVM）：{}", e),
        )
    })?;
    *guard_child().lock().unwrap() = Some(child);
    Ok(())
}

// ---------------------------------------------------------------------------
// RPC
// ---------------------------------------------------------------------------

async fn tcp_call(port: u16, req: &Value, timeout: Duration) -> AppResult<Value> {
    let mut line = serde_json::to_string(req).map_err(|e| IpcError::new(codes::BAD_REQUEST, e.to_string()))?;
    line.push('\n');
    let fut = async {
        let stream = TcpStream::connect(("127.0.0.1", port))
            .await
            .map_err(|e| IpcError::new(codes::SITE_UNAVAILABLE, format!("无法连接 Spider 运行时：{}", e)))?;
        let (rd, mut wr) = stream.into_split();
        wr.write_all(line.as_bytes())
            .await
            .map_err(|e| IpcError::new(codes::NETWORK_ERROR, format!("向 Spider Runtime 发送请求失败：{}", e)))?;
        wr.flush().await.ok();
        let mut reader = BufReader::new(rd);
        let mut buf = String::new();
        reader
            .read_line(&mut buf)
            .await
            .map_err(|e| IpcError::new(codes::NETWORK_ERROR, format!("读取 Spider Runtime 响应失败：{}", e)))?;
        if buf.trim().is_empty() {
            return Err(IpcError::new(codes::NETWORK_ERROR, "Spider Runtime 连接已关闭（宿主可能已退出）"));
        }
        serde_json::from_str::<Value>(buf.trim())
            .map_err(|e| IpcError::new(codes::PARSE_ERROR, format!("Spider Runtime 响应不是合法 JSON：{}", e)))
    };
    match tokio::time::timeout(timeout, fut).await {
        Ok(r) => r,
        Err(_) => Err(IpcError::new(codes::TIMEOUT, "Spider 运行时响应超时")),
    }
}

/// Low-level authenticated RPC. Returns the host's `data` object on success.
async fn rpc(core: &Arc<AppCore>, payload: Value, timeout: Duration) -> AppResult<Value> {
    let port = host_port(core);
    let token = host_token(core);
    let mut req = payload;
    if let Some(o) = req.as_object_mut() {
        o.insert("token".into(), json!(token));
    } else {
        return Err(IpcError::new(codes::BAD_REQUEST, "无效的 RPC 请求"));
    }
    let resp = tcp_call(port, &req, timeout).await?;
    if resp.get("ok").and_then(|v| v.as_bool()).unwrap_or(false) {
        Ok(resp.get("data").cloned().unwrap_or(Value::Null))
    } else {
        let err = resp.get("error").cloned().unwrap_or(Value::Null);
        let kind = err.get("kind").and_then(|v| v.as_str()).unwrap_or("runtime_error");
        let msg = err.get("message").and_then(|v| v.as_str()).unwrap_or("Spider 执行失败");
        let code = match kind {
            "timeout" => codes::TIMEOUT,
            "plugin_not_loaded" | "class_not_found" | "not_a_spider" | "init_failed" => codes::SITE_UNAVAILABLE,
            "network_on_main_thread" | "native_load_failed" | "missing_class" | "missing_member" => codes::UPSTREAM_ERROR,
            _ => codes::UPSTREAM_ERROR,
        };
        Err(IpcError::with_meta(
            code,
            format!("Spider 执行失败[{}]：{}", kind, truncate(msg, 300)),
            json!({ "runtime_kind": kind, "error_type": err.get("type"), "chain": err.get("chain") }),
        ))
    }
}

pub async fn rpc_ping(core: &Arc<AppCore>, timeout_ms: u64) -> bool {
    let port = host_port(core);
    let token = host_token(core);
    let req = json!({ "cmd": "ping", "token": token });
    match tcp_call(port, &req, Duration::from_millis(timeout_ms)).await {
        Ok(v) => v.get("ok").and_then(|x| x.as_bool()).unwrap_or(false),
        Err(_) => false,
    }
}

// ---------------------------------------------------------------------------
// Runtime lifecycle
// ---------------------------------------------------------------------------

pub async fn runtime_status(core: &Arc<AppCore>) -> Value {
    let enabled = setting_bool(core, "spider_runtime_enabled", true);
    let port = host_port(core);
    let reachable = if enabled { rpc_ping(core, 600).await } else { false };
    let plugins_dir = plugin_cache_dir(core);
    let cached = std::fs::read_dir(&plugins_dir)
        .map(|it| {
            it.flatten()
                .filter(|e| e.path().extension().map(|x| x == "jar" || x == "bin").unwrap_or(false))
                .count()
        })
        .unwrap_or(0);
    let host_info = if reachable {
        rpc(core, json!({ "cmd": "ping" }), Duration::from_secs(3)).await.ok()
    } else {
        None
    };
    let dir = guard_runtime_dir(core);
    let installed = guard_java(&dir).is_file();
    let extracted_mb = if installed { dir_size(&dir) / (1024 * 1024) } else { 0 };
    let bundle_mb = (GUARD_RUNTIME_ZIP.len() as u64 + 1024 * 1024 - 1) / (1024 * 1024);
    json!({
        "enabled": enabled,
        "reachable": reachable,
        "host_port": port,
        "runtime": "guard-jvm",
        "java_path": guard_java(&dir).to_string_lossy(),
        "runtime_dir": dir.to_string_lossy(),
        "runtime_installed": installed,
        "runtime_size_mb": extracted_mb,
        "bundle_size_mb": bundle_mb,
        "plugins_cached": cached,
        "host": host_info,
        "message": if !enabled {
            "Spider 运行时已在设置中关闭"
        } else if reachable {
            "运行中（内置 Guard 运行时，无需模拟器）"
        } else if installed {
            "未启动（点击「启动」即可，无需安装任何模拟器）"
        } else {
            "未启动（首次启动会自动解压内置运行库，约 55 MB 磁盘占用）"
        },
    })
}

fn plugin_cache_dir(core: &Arc<AppCore>) -> PathBuf {
    core.dir.join("spider_runtime").join("plugins")
}

const HOST_FP_KEY: &str = "spider_host_runtime";

fn host_fp_matches(core: &Arc<AppCore>) -> bool {
    let conn = core.db.lock().unwrap();
    db::get_setting_str(&conn, HOST_FP_KEY, "") == runtime_fingerprint()
}

fn record_host_fp(core: &Arc<AppCore>) {
    let conn = core.db.lock().unwrap();
    let _ = db::set_setting_raw(&conn, HOST_FP_KEY, &json!(runtime_fingerprint()).to_string());
}

fn clear_host_fp(core: &Arc<AppCore>) {
    let conn = core.db.lock().unwrap();
    let _ = db::set_setting_raw(&conn, HOST_FP_KEY, &json!("").to_string());
}

fn runtime_lock() -> &'static tokio::sync::Mutex<()> {
    static LOCK: OnceLock<tokio::sync::Mutex<()>> = OnceLock::new();
    LOCK.get_or_init(|| tokio::sync::Mutex::new(()))
}

pub async fn runtime_start(core: &Arc<AppCore>) -> AppResult<Value> {
    let _guard = runtime_lock().lock().await;
    runtime_start_inner(core).await
}

async fn runtime_start_inner(core: &Arc<AppCore>) -> AppResult<Value> {
    if !setting_bool(core, "spider_runtime_enabled", true) {
        return Err(IpcError::new(codes::SITE_UNAVAILABLE, "Spider 运行时已在设置中关闭"));
    }
    if rpc_ping(core, 800).await {
        if host_fp_matches(core) {
            let _ = rpc(core, json!({ "cmd": "set_abi", "abi": "arm64-v8a" }), Duration::from_secs(5)).await;
            return Ok(runtime_status(core).await);
        }
        // The process is still alive from an older app build / embedded bundle (it has
        // no fingerprint recorded or an outdated one). It lacks newer host behavior
        // (e.g. cloud-drive credential injection), so stop it before extracting the
        // refreshed runtime files (which may otherwise be locked on Windows).
        let _ = runtime_stop_inner(core).await;
    }
    let dir = ensure_guard_runtime_extracted(core)?;
    let port = host_port(core);
    let token = host_token(core);
    spawn_guard_host(core, &dir, port, &token)?;
    let started = Instant::now();
    let mut up = false;
    while started.elapsed() < Duration::from_secs(25) {
        if rpc_ping(core, 700).await {
            up = true;
            break;
        }
        let exited = guard_child()
            .lock()
            .unwrap()
            .as_mut()
            .map(|c| matches!(c.try_wait(), Ok(Some(_))))
            .unwrap_or(false);
        if exited {
            break;
        }
        tokio::time::sleep(Duration::from_millis(250)).await;
    }
    if !up {
        let tail = tail_file(&guard_runtime_cache_dir(core).join("guard-host.log"), 1500);
        return Err(IpcError::with_meta(
            codes::SITE_UNAVAILABLE,
            format!("Guard 运行时启动失败：内置 JVM 未在端口 {} 响应", port),
            json!({ "log_tail": tail }),
        ));
    }
    record_host_fp(core);
    loaded_jars().lock().unwrap().clear();
    let _ = rpc(core, json!({ "cmd": "set_abi", "abi": "arm64-v8a" }), Duration::from_secs(5)).await;
    Ok(runtime_status(core).await)
}

pub async fn runtime_stop(core: &Arc<AppCore>) -> AppResult<Value> {
    let _guard = runtime_lock().lock().await;
    runtime_stop_inner(core).await
}

async fn runtime_stop_inner(core: &Arc<AppCore>) -> AppResult<Value> {
    if rpc_ping(core, 600).await {
        let token = host_token(core);
        let port = host_port(core);
        let _ = tcp_call(port, &json!({ "cmd": "shutdown", "token": token }), Duration::from_secs(3)).await;
        // Wait for the listening port to go away (also covers a host process left
        // behind by a previous app instance, which guard_child() does not track).
        for _ in 0..20 {
            if !rpc_ping(core, 250).await {
                break;
            }
            tokio::time::sleep(Duration::from_millis(150)).await;
        }
    }
    loaded_jars().lock().unwrap().clear();
    let child = guard_child().lock().unwrap().take();
    if let Some(mut c) = child {
        let mut exited = false;
        for _ in 0..10 {
            if matches!(c.try_wait(), Ok(Some(_))) {
                exited = true;
                break;
            }
            tokio::time::sleep(Duration::from_millis(150)).await;
        }
        if !exited {
            let _ = c.kill();
            let _ = c.wait();
        }
    }
    clear_host_fp(core);
    tokio::time::sleep(Duration::from_millis(150)).await;
    Ok(runtime_status(core).await)
}

pub async fn runtime_restart(core: &Arc<AppCore>) -> AppResult<Value> {
    let _ = runtime_stop(core).await;
    runtime_start(core).await
}

async fn ensure_runtime_ready(core: &Arc<AppCore>) -> AppResult<()> {
    if !setting_bool(core, "spider_runtime_enabled", true) {
        return Err(IpcError::new(codes::SITE_UNAVAILABLE, "Spider 运行时已在设置中关闭"));
    }
    if rpc_ping(core, 800).await && host_fp_matches(core) {
        return Ok(());
    }
    runtime_start(core).await.map(|_| ())
}

/// Warm the Guard Runtime at app launch so the first detail click does not pay
/// JVM startup + plugin unpack/decrypt + spider `init` latency (several seconds
/// that used to surface as a long "正在加载播放线路…" wait).
pub async fn prewarm(core: &Arc<AppCore>) {
    if !setting_bool(core, "spider_runtime_enabled", true) {
        return;
    }
    let ctxs: Vec<SiteCtx> = {
        let conn = core.db.lock().unwrap();
        let mut out: Vec<SiteCtx> = Vec::new();
        for site in db::list_sites(&conn, None) {
            if !site.enabled || !site.available {
                continue;
            }
            let Some((_site, _source, ctx)) = db::site_ctx(&conn, site.id) else { continue };
            if runtime_of(&ctx) != SiteRuntime::JavaSpider {
                continue;
            }
            if out
                .iter()
                .any(|c| c.api_url == ctx.api_url && c.ext == ctx.ext && c.spider == ctx.spider && c.jar == ctx.jar)
            {
                continue;
            }
            out.push(ctx);
            if out.len() >= 4 {
                break;
            }
        }
        out
    };
    if ctxs.is_empty() {
        return;
    }
    if runtime_start(core).await.is_err() {
        return;
    }
    for ctx in ctxs {
        let Ok((jar_id, jar_path)) = ensure_plugin_file(core, &ctx).await else { continue };
        if ensure_plugin_loaded(core, &jar_id, &jar_path).await.is_err() {
            continue;
        }
        // `init` instantiates the spider (runs plugin init, starts its embedded proxy
        // and applies cloud-drive credentials); subsequent detail/player calls reuse it.
        let prio = scheduler::priority_cell(scheduler::PRIO_BACKGROUND);
        let _ = invoke_prio(core, &ctx, "init", json!([]), Duration::from_secs(35), &prio, None).await;
    }
}

// ---------------------------------------------------------------------------
// Plugin management
// ---------------------------------------------------------------------------

fn parse_plugin_spec(spec: &str) -> (String, Option<String>) {
    let mut parts = spec.split(';').map(|s| s.trim()).filter(|s| !s.is_empty());
    let url = parts.next().unwrap_or("").to_string();
    let mut md5 = None;
    let mut prev = String::new();
    for p in parts {
        let pl = p.to_ascii_lowercase();
        if pl == "md5" {
            prev = "md5".into();
            continue;
        }
        if prev == "md5" || (p.len() == 32 && p.chars().all(|c| c.is_ascii_hexdigit())) {
            md5 = Some(pl);
            prev.clear();
        } else {
            prev = pl;
        }
    }
    (url, md5)
}

async fn ensure_plugin_file(core: &Arc<AppCore>, ctx: &SiteCtx) -> AppResult<(String, String)> {
    let spec = ctx.plugin_spec();
    if spec.is_empty() {
        return Err(IpcError::new(
            codes::SITE_UNAVAILABLE,
            "该站点没有可用的 Spider 插件声明（配置缺少顶层 spider / 站点 jar）",
        ));
    }
    let (url, want_md5) = parse_plugin_spec(&spec);
    if url.is_empty() {
        return Err(IpcError::new(codes::BAD_REQUEST, "Spider 插件声明格式无效"));
    }
    let dir = plugin_cache_dir(core);
    std::fs::create_dir_all(&dir).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
    if let Some(md5) = want_md5.as_ref() {
        let path = dir.join(format!("{}.jar", md5));
        if path.is_file() && std::fs::metadata(&path).map(|m| m.len() > 0).unwrap_or(false) {
            return Ok((md5.clone(), path.to_string_lossy().to_string()));
        }
    }
    let ua = net::default_ua(core).await;
    let fetched = net::fetch_bytes(
        core,
        &url,
        Zone::ConfigMetadata,
        &[],
        &ua,
        Duration::from_secs(40),
        32 * 1024 * 1024,
        true,
        None,
    )
    .await
    .map_err(|e| IpcError::new(codes::NETWORK_ERROR, format!("下载 Spider 插件失败：{}", e.message)))?;
    let bytes = fetched.body;
    if bytes.is_empty() {
        return Err(IpcError::new(codes::PARSE_ERROR, "下载到的 Spider 插件为空"));
    }
    let actual = md5_hex(&bytes);
    if let Some(want) = want_md5.as_ref() {
        if !actual.eq_ignore_ascii_case(want) {
            return Err(IpcError::new(
                codes::PARSE_ERROR,
                format!("Spider 插件 MD5 校验失败（期望 {}，实际 {}）", want, actual),
            ));
        }
    }
    let path = dir.join(format!("{}.jar", actual));
    let tmp = path.with_extension("jar.tmp");
    std::fs::write(&tmp, &bytes).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
    std::fs::rename(&tmp, &path).map_err(|e| IpcError::new(codes::CACHE_ERROR, e.to_string()))?;
    Ok((actual, path.to_string_lossy().to_string()))
}

/// Single-flight lock per plugin jar so concurrent sites sharing a jar do not
/// all race `load_plugin` (and unpack/decrypt the same dex several times).
fn plugin_load_lock(jar_id: &str) -> Arc<tokio::sync::Mutex<()>> {
    static LOCKS: OnceLock<Mutex<HashMap<String, Arc<tokio::sync::Mutex<()>>>>> = OnceLock::new();
    let map = LOCKS.get_or_init(|| Mutex::new(HashMap::new()));
    let mut m = map.lock().unwrap();
    if m.len() > 64 {
        m.retain(|_, v| Arc::strong_count(v) > 1);
    }
    m.entry(jar_id.to_string())
        .or_insert_with(|| Arc::new(tokio::sync::Mutex::new(())))
        .clone()
}

fn release_plugin_load_lock(jar_id: &str, lock: &Arc<tokio::sync::Mutex<()>>) {
    static LOCKS: OnceLock<Mutex<HashMap<String, Arc<tokio::sync::Mutex<()>>>>> = OnceLock::new();
    if let Some(map) = LOCKS.get() {
        let mut m = map.lock().unwrap();
        if let Some(existing) = m.get(jar_id) {
            if Arc::ptr_eq(existing, lock) && Arc::strong_count(existing) <= 2 {
                m.remove(jar_id);
            }
        }
    }
}

async fn ensure_plugin_loaded(core: &Arc<AppCore>, jar_id: &str, jar_path: &str) -> AppResult<()> {
    if loaded_jars().lock().unwrap().contains(jar_id) {
        return Ok(());
    }
    let lock = plugin_load_lock(jar_id);
    let outcome = async {
        let _guard = lock.lock().await;
        if loaded_jars().lock().unwrap().contains(jar_id) {
            return Ok(());
        }
        ensure_runtime_ready(core).await?;
        let bytes = std::fs::read(jar_path).map_err(|e| IpcError::new(codes::CACHE_ERROR, format!("读取插件缓存失败：{}", e)))?;
        let b64 = base64::engine::general_purpose::STANDARD.encode(&bytes);
        rpc(
            core,
            json!({ "cmd": "load_plugin", "jarId": jar_id, "jarBase64": b64 }),
            Duration::from_secs(45),
        )
        .await?;
        loaded_jars().lock().unwrap().insert(jar_id.to_string());
        Ok(())
    }
    .await;
    release_plugin_load_lock(jar_id, &lock);
    outcome
}

/// Rewrite site `ext` so cloud-drive spiders (玩偶哥哥 / 盘搜 / 我的云盘 …) load the
/// user's own cookies from SleeTV's loopback credential endpoint instead of a
/// TVBox-internal relative file such as `tvfan/Cloud-drive.txt`.
fn effective_ext(core: &Arc<AppCore>, ctx: &SiteCtx) -> String {
    let raw = ctx.ext.trim();
    if raw.is_empty() || !raw.starts_with('{') {
        return raw.to_string();
    }
    let Ok(serde_json::Value::Object(mut map)) = serde_json::from_str::<serde_json::Value>(raw) else {
        return raw.to_string();
    };
    let needs_rewrite = map
        .get("Cloud-drive")
        .and_then(|v| v.as_str())
        .map(|s| {
            let t = s.trim();
            !t.is_empty() && !t.starts_with("http://") && !t.starts_with("https://")
        })
        .unwrap_or(false);
    if !needs_rewrite {
        return raw.to_string();
    }
    match crate::proxy::ensure_proxy(core) {
        Ok(port) => {
            let url = format!(
                "http://127.0.0.1:{}/pan/cloud-drive.json?token={}",
                port, core.proxy.global_token
            );
            map.insert("Cloud-drive".into(), serde_json::Value::String(url));
            serde_json::Value::Object(map).to_string()
        }
        Err(_) => raw.to_string(),
    }
}

/// Drop every live spider instance — called after cloud-drive credentials change
/// so the next invoke re-runs `init` with the new cookie file.
pub async fn destroy_all(core: &Arc<AppCore>) {
    let _ = rpc(core, json!({ "cmd": "destroy" }), Duration::from_secs(5)).await;
}

/// Invoke a CatVod Spider method on the Guard Runtime (default browse priority).
pub async fn invoke(core: &Arc<AppCore>, ctx: &SiteCtx, method: &str, args: Value, timeout: Duration) -> AppResult<String> {
    let prio = scheduler::priority_cell(scheduler::PRIO_BROWSE);
    invoke_prio(core, ctx, method, args, timeout, &prio, None).await
}

/// Scheduled Guard Runtime invocation: acquires the per-site Java/JS serial
/// gate, coalesces plugin loading, and quarantines the gate briefly if the RPC
/// times out (the JVM thread may still be inside the spider monitor).
pub async fn invoke_prio(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    method: &str,
    args: Value,
    timeout: Duration,
    prio: &PriorityCell,
    group: Option<&str>,
) -> AppResult<String> {
    let permit = core
        .scheduler
        .acquire(SchedKind::Java, ctx.site_id, prio.clone(), group.map(|s| s.to_string()))
        .await?;
    let result = invoke_inner(core, ctx, method, args, timeout).await;
    if let Err(e) = &result {
        if e.code == codes::TIMEOUT {
            permit.java_timeout_quarantine();
        }
    }
    drop(permit);
    result
}

async fn invoke_inner(core: &Arc<AppCore>, ctx: &SiteCtx, method: &str, args: Value, timeout: Duration) -> AppResult<String> {
    let (jar_id, jar_path) = ensure_plugin_file(core, ctx).await?;
    let ext = effective_ext(core, ctx);
    for attempt in 0..2 {
        ensure_plugin_loaded(core, &jar_id, &jar_path).await?;
        let payload = json!({
            "cmd": "invoke",
            "jarId": jar_id,
            "siteKey": ctx.site_key,
            "api": ctx.api_url,
            "ext": ext,
            "pan": crate::pan::credentials_json(core),
            "method": method,
            "args": args,
        });
        match rpc(core, payload, timeout).await {
            Ok(data) => {
                let result = data.get("result").cloned().unwrap_or(Value::Null);
                return Ok(match result {
                    Value::String(s) => s,
                    Value::Null => String::new(),
                    other => other.to_string(),
                });
            }
            Err(e) if attempt == 0 && is_plugin_lost(&e) => {
                loaded_jars().lock().unwrap().remove(&jar_id);
                continue;
            }
            Err(e) => return Err(e),
        }
    }
    Err(IpcError::new(codes::UPSTREAM_ERROR, "Spider 调用失败"))
}

fn is_plugin_lost(e: &IpcError) -> bool {
    e.meta
        .as_ref()
        .and_then(|m| m.get("runtime_kind"))
        .and_then(|v| v.as_str())
        .map(|k| k == "plugin_not_loaded" || k == "class_not_found")
        .unwrap_or(false)
}

// ---------------------------------------------------------------------------
// TVBox Spider JSON -> sleeTV model
// ---------------------------------------------------------------------------

fn parse_json_result(raw: &str) -> AppResult<Value> {
    let t = raw.trim().trim_start_matches('\u{feff}');
    if t.is_empty() {
        return Err(IpcError::new(codes::PARSE_ERROR, "Spider 返回了空结果"));
    }
    serde_json::from_str::<Value>(t).map_err(|e| {
        IpcError::new(
            codes::PARSE_ERROR,
            format!("Spider 返回内容不是合法 JSON：{}（开头：{}）", e, truncate(t, 80)),
        )
    })
}

/// True when the spider returned an empty string. For `searchContent` an empty
/// result normally just means "no hits for this keyword", not a failure.
pub fn is_empty_result_err(e: &IpcError) -> bool {
    e.code == codes::PARSE_ERROR && e.message.contains("Spider 返回了空结果")
}

pub fn parse_home(raw: &str) -> AppResult<(Vec<Category>, Value)> {
    let v = parse_json_result(raw)?;
    let mut cats = Vec::new();
    if let Some(arr) = v.get("class").and_then(|c| c.as_array()) {
        for (i, c) in arr.iter().enumerate() {
            let id = value_field_str(c, &["type_id", "type", "id"]);
            let name = value_field_str(c, &["type_name", "name", "title"]);
            let pid = value_field_str(c, &["type_pid", "pid"]);
            if id.is_empty() && name.is_empty() {
                continue;
            }
            cats.push(Category {
                id: if id.is_empty() { format!("{}", i) } else { id },
                name: if name.is_empty() { format!("分类 {}", i + 1) } else { name },
                pid,
            });
        }
    }
    let filters = v.get("filters").cloned().unwrap_or(Value::Null);
    Ok((cats, filters))
}

fn map_spider_item(raw: &Value, ctx: &SiteCtx) -> Option<MediaItem> {
    let key = value_field_str(raw, &["vod_id", "id", "vod_key"]);
    if key.is_empty() {
        return None;
    }
    let title = {
        let t = value_field_str(raw, &["vod_name", "vod_title", "title", "vod_en"]);
        if t.is_empty() { "未命名".to_string() } else { t }
    };
    let cover_raw = adapters::clean_pic_url(&value_field_str(raw, &["vod_pic", "vod_pic_thumb", "cover", "pic"]));
    let backdrop_raw = adapters::clean_pic_url(&value_field_str(raw, &["vod_pic_slide", "vod_pic_thumb", "vod_pic"]));
    let cover_url = if cover_raw.starts_with("http") || cover_raw.starts_with("data:") {
        cover_raw.clone()
    } else if cover_raw.is_empty() {
        String::new()
    } else {
        resolve_spider_url(&ctx.api_url, &cover_raw)
    };
    let backdrop_url = if backdrop_raw.starts_with("http") {
        backdrop_raw
    } else if backdrop_raw.is_empty() {
        String::new()
    } else {
        resolve_spider_url(&ctx.api_url, &backdrop_raw)
    };
    let tag = value_field_str(raw, &["vod_tag"]).to_ascii_lowercase();
    let is_folder = tag == "folder" || tag == "cover";
    Some(MediaItem {
        key,
        site_id: ctx.site_id,
        site_key: ctx.site_key.clone(),
        site_name: ctx.site_name.clone(),
        source_id: ctx.source_id,
        source_name: ctx.source_name.clone(),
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
        description: crate::util::html_to_text(&value_field_str(raw, &["vod_content", "vod_blurb", "description", "vod_des"])),
        alt_sources: Vec::new(),
        is_folder,
    })
}

fn resolve_spider_url(base: &str, raw: &str) -> String {
    if raw.starts_with("http://") || raw.starts_with("https://") || raw.starts_with("data:") {
        return raw.to_string();
    }
    if raw.starts_with("//") {
        return format!("https:{}", raw);
    }
    url::Url::parse(base).ok().and_then(|b| b.join(raw).ok()).map(|u| u.to_string()).unwrap_or_else(|| raw.to_string())
}

pub struct SpiderList {
    pub items: Vec<MediaItem>,
    pub page_count: Option<u32>,
    pub total: u64,
}

pub fn parse_list(raw: &str, ctx: &SiteCtx) -> AppResult<SpiderList> {
    let v = parse_json_result(raw)?;
    let mut items = Vec::new();
    if let Some(arr) = v.get("list").and_then(|l| l.as_array()) {
        for it in arr {
            if let Some(m) = map_spider_item(it, ctx) {
                items.push(m);
            }
        }
    }
    let pc = v.get("pagecount").and_then(|x| x.as_i64()).filter(|n| *n > 0).map(|n| n.min(u32::MAX as i64) as u32);
    let total = v.get("total").and_then(|x| x.as_i64()).filter(|n| *n >= 0).map(|n| n as u64).unwrap_or(0);
    Ok(SpiderList { items, page_count: pc, total })
}

pub fn parse_detail(raw: &str, ctx: &SiteCtx, fallback: &MediaItem) -> AppResult<Detail> {
    let v = parse_json_result(raw)?;
    let arr = v.get("list").and_then(|l| l.as_array()).cloned().unwrap_or_default();
    let Some(first) = arr.first() else {
        return Err(IpcError::new(codes::PARSE_ERROR, "Spider 详情为空（该站点可能只提供片单/推荐）"));
    };
    let mut item = map_spider_item(first, ctx).unwrap_or_else(|| fallback.clone());
    if item.title == "未命名" && !fallback.title.is_empty() {
        item.title = fallback.title.clone();
    }
    if item.cover_url.is_empty() && !fallback.cover_url.is_empty() {
        item.cover_url = fallback.cover_url.clone();
    }
    let description = {
        let a = crate::util::html_to_text(&value_field_str(first, &["vod_content", "vod_blurb", "description"]));
        if a.is_empty() {
            crate::util::html_to_text(&value_field_str(first, &["vod_blurb", "vod_des"]))
        } else {
            a
        }
    };
    if item.description.is_empty() {
        item.description = description.clone();
    }
    let froms: Vec<String> = value_field_str(first, &["vod_play_from"])
        .split("$$$")
        .map(|s| s.trim().to_string())
        .collect();
    let urls_raw = value_field_str(first, &["vod_play_url"]);
    let mut lines: Vec<PlayLine> = Vec::new();
    for (li, line_raw) in urls_raw.split("$$$").enumerate() {
        let line_raw = line_raw.trim();
        if line_raw.is_empty() {
            continue;
        }
        let name = froms.get(li).map(|s| s.trim()).filter(|s| !s.is_empty()).map(|s| s.to_string()).unwrap_or_else(|| format!("线路{}", li + 1));
        let mut episodes = Vec::new();
        for (ei, ep) in line_raw.split('#').enumerate() {
            let ep = ep.trim();
            if ep.is_empty() {
                continue;
            }
            let (ename, eurl) = match ep.split_once('$') {
                Some((n, u)) if !u.trim().is_empty() => (n.trim().to_string(), u.trim().to_string()),
                _ => (format!("第{}集", ei + 1), ep.to_string()),
            };
            episodes.push(Episode { name: if ename.is_empty() { format!("第{}集", ei + 1) } else { ename }, url: eurl });
        }
        if !episodes.is_empty() {
            lines.push(PlayLine { name, episodes });
        }
    }
    Ok(Detail { item, description, lines })
}

// ---------------------------------------------------------------------------
// playerContent resolution
// ---------------------------------------------------------------------------

pub struct PlayerOutcome {
    pub url: String,
    pub headers: Vec<(String, String)>,
    pub parse: i64,
    pub raw_json: Value,
}

fn parse_header_value(v: &Value) -> Vec<(String, String)> {
    let mut out = Vec::new();
    match v {
        Value::Object(map) => {
            for (k, val) in map {
                let s = match val {
                    Value::String(s) => s.clone(),
                    other => other.to_string(),
                };
                if !s.trim().is_empty() {
                    out.push((k.clone(), s));
                }
            }
        }
        Value::String(s) => {
            let t = s.trim();
            if t.starts_with('{') {
                if let Ok(Value::Object(map)) = serde_json::from_str::<Value>(t) {
                    for (k, val) in map {
                        out.push((k, val.as_str().map(|x| x.to_string()).unwrap_or_else(|| val.to_string())));
                    }
                }
            } else {
                out.extend(parse_kv_lines(t));
            }
        }
        _ => {}
    }
    out
}

/// Parses `Key:Value;Key2:Value2` or newline separated `Key: Value` header blobs.
fn parse_kv_lines(t: &str) -> Vec<(String, String)> {
    let mut out = Vec::new();
    for line in t.split(['\n', '\r']) {
        let line = line.trim();
        if line.is_empty() {
            continue;
        }
        for part in line.split(';') {
            let part = part.trim();
            if let Some((k, v)) = part.split_once(':') {
                let k = k.trim();
                let v = v.trim();
                if !k.is_empty() && !v.is_empty() && k.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_') {
                    out.push((k.to_string(), v.to_string()));
                }
            }
        }
    }
    out
}

fn parse_query_string(q: &str) -> HashMap<String, String> {
    let mut out = HashMap::new();
    for pair in q.split('&') {
        if pair.is_empty() {
            continue;
        }
        let (k, v) = pair.split_once('=').unwrap_or((pair, ""));
        out.insert(percent_decode(k), percent_decode(v));
    }
    out
}

fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        match b[i] {
            b'%' if i + 2 < b.len() => {
                let h = |c: u8| -> Option<u8> {
                    match c {
                        b'0'..=b'9' => Some(c - b'0'),
                        b'a'..=b'f' => Some(c - b'a' + 10),
                        b'A'..=b'F' => Some(c - b'A' + 10),
                        _ => None,
                    }
                };
                if let (Some(x), Some(y)) = (h(b[i + 1]), h(b[i + 2])) {
                    out.push((x << 4) | y);
                    i += 3;
                    continue;
                }
                out.push(b[i]);
                i += 1;
            }
            b'+' => {
                out.push(b' ');
                i += 1;
            }
            c => {
                out.push(c);
                i += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Extracts the first real URL from a `url` array. Several spiders (e.g. BiliGuard)
/// return `["清晰 480P", "http://127.0.0.1:-1/proxy?do=bili&...", "流畅 360P", "..."]`
/// — label/URL pairs — so blindly taking element 0 yields a quality label instead of a URL.
fn pick_url_from_array(arr: &[Value]) -> String {
    let mut fallback = String::new();
    for item in arr {
        let Some(s) = item.as_str() else { continue };
        let t = s.trim();
        if t.is_empty() {
            continue;
        }
        let lower = t.to_ascii_lowercase();
        if lower.starts_with("http://") || lower.starts_with("https://") {
            return t.to_string();
        }
        if fallback.is_empty() && (lower.contains("://") || lower.contains("/proxy?")) {
            fallback = t.to_string();
        }
    }
    fallback
}

pub fn unwrap_player_result(raw: &str) -> AppResult<PlayerOutcome> {
    let v = parse_json_result(raw)?;
    let mut url = match v.get("url") {
        Some(Value::String(s)) => s.trim().to_string(),
        Some(Value::Array(arr)) => pick_url_from_array(arr),
        _ => String::new(),
    };
    let mut headers: Vec<(String, String)> = v.get("header").map(parse_header_value).unwrap_or_default();
    let parse = v.get("parse").and_then(|p| p.as_i64().or_else(|| p.as_str().and_then(|s| s.parse().ok()))).unwrap_or(0);
    if url.is_empty() {
        // Spiders often explain why there is no URL in `msg` / `errMsg` (e.g.
        // "未扫码登录无法观看"). Surface that so the UI can show an actionable reason.
        let hint = ["msg", "errMsg", "message", "error"]
            .iter()
            .filter_map(|k| v.get(*k).and_then(|x| x.as_str()))
            .map(|s| s.trim())
            .find(|s| !s.is_empty())
            .unwrap_or("");
        let msg = if hint.is_empty() {
            "Spider 未返回播放地址".to_string()
        } else {
            format!("Spider 未返回播放地址：{}", truncate(hint, 120))
        };
        return Err(IpcError::new(codes::PLAY_URL_UNKNOWN, msg));
    }
    // TVBox local proxy placeholder: http://127.0.0.1:-1/proxy?do=m3u8&url=<encoded>&headers=<b64>
    // Note the port is literally "-1" in many spiders, so `url::Url::parse` rejects it;
    // parse the placeholder manually.
    let lower = url.to_ascii_lowercase();
    let is_local_proxy = (lower.starts_with("http://127.0.0.1") || lower.starts_with("http://localhost") || lower.starts_with("http://0.0.0.0"))
        && lower.contains("/proxy");
    if is_local_proxy {
        if let Some((_, q)) = url.split_once('?') {
            let params = parse_query_string(q);
            if let Some(inner) = params.get("url").map(|s| s.trim().to_string()).filter(|s| !s.is_empty()) {
                url = inner;
                if let Some(h) = params.get("headers") {
                    if let Ok(b) = base64::engine::general_purpose::STANDARD.decode(h.trim()) {
                        if let Ok(s) = String::from_utf8(b) {
                            headers.extend(parse_kv_lines(&s));
                        }
                    }
                }
            }
        }
    }
    Ok(PlayerOutcome { url, headers, parse, raw_json: v })
}

/// TVBox local-proxy placeholder (e.g. `http://127.0.0.1:-1/proxy?do=bili&aid=..&cid=..`)
/// returns its `do=` handler and query params, if the URL is such a placeholder.
fn local_proxy_query(url: &str) -> Option<HashMap<String, String>> {
    let lower = url.to_ascii_lowercase();
    let is_local_proxy = (lower.starts_with("http://127.0.0.1") || lower.starts_with("http://localhost") || lower.starts_with("http://0.0.0.0"))
        && lower.contains("/proxy");
    if !is_local_proxy {
        return None;
    }
    url.split_once('?').map(|(_, q)| parse_query_string(q))
}

/// Resolves the Bilibili proxy placeholder (`do=bili&aid=..&cid=..&qn=..&type=mpd`)
/// into a directly playable progressive MP4 URL via Bilibili's HTML5 playurl API.
/// The DASH manifest would need a dedicated MPD/segment proxy; the HTML5 endpoint
/// returns a single MP4 (<=480p, no login) that sleeTV's player can play directly.
async fn resolve_bili_placeholder(core: &Arc<AppCore>, outcome: PlayerOutcome) -> AppResult<PlayerOutcome> {
    let Some(params) = local_proxy_query(&outcome.url) else {
        return Ok(outcome);
    };
    if params.get("do").map(|s| s.as_str()) != Some("bili") {
        return Ok(outcome);
    }
    let aid = params.get("aid").cloned().unwrap_or_default();
    let cid = params.get("cid").cloned().unwrap_or_default();
    if aid.is_empty() || cid.is_empty() {
        return Ok(outcome);
    }
    let qn = params.get("qn").cloned().unwrap_or_else(|| "32".to_string());
    let mut headers = outcome.headers.clone();
    let has_header = |hs: &[(String, String)], k: &str| hs.iter().any(|(n, _)| n.eq_ignore_ascii_case(k));
    if !has_header(&headers, "Referer") {
        headers.push(("Referer".to_string(), "https://www.bilibili.com/".to_string()));
    }
    let ua = headers
        .iter()
        .find(|(k, _)| k.eq_ignore_ascii_case("User-Agent"))
        .map(|(_, v)| v.clone())
        .unwrap_or_else(|| "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/117.0.0.0 Safari/537.36".to_string());
    let api = format!(
        "https://api.bilibili.com/x/player/playurl?avid={aid}&cid={cid}&qn={qn}&fnval=1&platform=html5&high_quality=1&otype=json"
    );
    let fetched = net::fetch_bytes(
        core,
        &api,
        Zone::ConfigMetadata,
        &headers,
        &ua,
        Duration::from_secs(15),
        2 * 1024 * 1024,
        true,
        Some("https://www.bilibili.com/"),
    )
    .await?;
    let text = fetched.text();
    let v: Value = serde_json::from_str(text.trim_start_matches('\u{feff}').trim())
        .map_err(|_| IpcError::new(codes::PARSE_ERROR, "Bilibili 播放接口返回了非 JSON 数据"))?;
    let durl = v
        .pointer("/data/durl/0/url")
        .and_then(|x| x.as_str())
        .or_else(|| v.pointer("/data/durl/0/backup_url/0").and_then(|x| x.as_str()))
        .unwrap_or("")
        .trim()
        .to_string();
    if durl.is_empty() {
        let code = v.get("code").and_then(|c| c.as_i64()).unwrap_or(-1);
        let msg = v.get("message").and_then(|m| m.as_str()).unwrap_or("无可用 durl");
        return Err(IpcError::new(codes::PLAY_URL_UNKNOWN, format!("Bilibili 播放地址解析失败（code={code} {msg}）")));
    }
    let mut raw = outcome.raw_json.clone();
    raw["url"] = json!(durl);
    raw["_resolved_from"] = json!(format!("bili-proxy(aid={aid},cid={cid},qn={qn})"));
    Ok(PlayerOutcome { url: durl, headers, parse: 0, raw_json: raw })
}

/// Calls `playerContent(flag, id, [])` on the runtime and resolves the result.
pub async fn resolve_player(core: &Arc<AppCore>, ctx: &SiteCtx, flag: &str, id: &str) -> AppResult<PlayerOutcome> {
    let prio = scheduler::priority_cell(scheduler::PRIO_USER);
    resolve_player_prio(core, ctx, flag, id, &prio, None).await
}

pub async fn resolve_player_prio(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    flag: &str,
    id: &str,
    prio: &PriorityCell,
    group: Option<&str>,
) -> AppResult<PlayerOutcome> {
    let raw = invoke_prio(core, ctx, "playerContent", json!([flag, id, []]), Duration::from_secs(75), prio, group).await?;
    // A few spiders return a bare URL string instead of JSON.
    if raw.starts_with("http://") || raw.starts_with("https://") {
        return Ok(PlayerOutcome {
            url: raw.trim().to_string(),
            headers: Vec::new(),
            parse: 0,
            raw_json: json!({ "url": raw.trim() }),
        });
    }
    let outcome = unwrap_player_result(&raw)?;
    resolve_bili_placeholder(core, outcome).await
}

// ---------------------------------------------------------------------------
// Runtime diagnostics command payloads
// ---------------------------------------------------------------------------

pub fn runtime_disabled_reason() -> &'static str {
    "Spider 运行时未就绪：请在「设置 → Spider 运行时」点击启动（内置 Guard 运行时，无需模拟器）"
}

// ---------------------------------------------------------------------------
// MD5 (for `url;md5;hash` plugin declarations)
// ---------------------------------------------------------------------------

pub fn md5_hex(data: &[u8]) -> String {
    let msg_len_bits = (data.len() as u64).wrapping_mul(8);
    let mut msg = data.to_vec();
    msg.push(0x80);
    while msg.len() % 64 != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&msg_len_bits.to_le_bytes());

    let s: [u32; 64] = [
        7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14,
        20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6,
        10, 15, 21,
    ];
    let mut k = [0u32; 64];
    for (i, slot) in k.iter_mut().enumerate() {
        *slot = (((i as f64 + 1.0).sin().abs()) * 4294967296.0).floor() as u32;
    }
    let (mut a0, mut b0, mut c0, mut d0) = (0x67452301u32, 0xefcdab89u32, 0x98badcfeu32, 0x10325476u32);
    for chunk in msg.chunks_exact(64) {
        let mut m = [0u32; 16];
        for (i, w) in m.iter_mut().enumerate() {
            *w = u32::from_le_bytes([chunk[i * 4], chunk[i * 4 + 1], chunk[i * 4 + 2], chunk[i * 4 + 3]]);
        }
        let (mut a, mut b, mut c, mut d) = (a0, b0, c0, d0);
        for i in 0..64 {
            let (f, g) = match i {
                0..=15 => ((b & c) | (!b & d), i),
                16..=31 => ((d & b) | (!d & c), (5 * i + 1) % 16),
                32..=47 => (b ^ c ^ d, (3 * i + 5) % 16),
                _ => (c ^ (b | !d), (7 * i) % 16),
            };
            let f = f.wrapping_add(a).wrapping_add(k[i]).wrapping_add(m[g]);
            a = d;
            d = c;
            c = b;
            b = b.wrapping_add(f.rotate_left(s[i]));
        }
        a0 = a0.wrapping_add(a);
        b0 = b0.wrapping_add(b);
        c0 = c0.wrapping_add(c);
        d0 = d0.wrapping_add(d);
    }
    let mut out = String::with_capacity(32);
    for w in [a0, b0, c0, d0] {
        for byte in w.to_le_bytes() {
            out.push_str(&format!("{:02x}", byte));
        }
    }
    out
}

fn crc32(data: &[u8]) -> u32 {
    let mut crc = 0xFFFF_FFFFu32;
    for &b in data {
        crc ^= b as u32;
        for _ in 0..8 {
            let mask = (crc & 1).wrapping_neg();
            crc = (crc >> 1) ^ (0xEDB8_8320 & mask);
        }
    }
    !crc
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extracts_embedded_runtime_and_starts_host() {
        use std::io::{BufRead, BufReader, Write as _};
        let base = std::env::temp_dir().join(format!("sleetv-guard-test-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&base);
        std::fs::create_dir_all(&base).unwrap();
        let dir = ensure_guard_runtime_extracted_at(&base.join("rt")).unwrap();
        assert!(guard_java(&dir).is_file(), "jre/bin/java.exe missing after extraction");
        assert!(dir.join("guard-host.jar").is_file(), "guard-host.jar missing");
        assert!(dir.join("lib").join("android-json.jar").is_file(), "lib jars missing");
        assert!(
            dir.join("lib").join("d2j").join("dex-translator-v2.4.jar").is_file(),
            "dex2jar jars missing"
        );
        let marker = std::fs::read_to_string(dir.join(".version")).unwrap();
        assert_eq!(marker.trim(), runtime_fingerprint());
        // second call is served from the extracted copy
        assert_eq!(ensure_guard_runtime_extracted_at(&base.join("rt")).unwrap(), dir);

        let port = {
            let l = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
            l.local_addr().unwrap().port()
        };
        let cache = base.join("cache");
        std::fs::create_dir_all(&cache).unwrap();
        let host_jar = dir.join("guard-host.jar");
        let cp = format!(
            "{};{};{}",
            host_jar.display(),
            dir.join("lib").join("*").display(),
            dir.join("lib").join("d2j").join("*").display()
        );
        let mut child = std::process::Command::new(guard_java(&dir))
            .arg("-noverify")
            .arg("-Xmx320m")
            .arg(format!("-Xbootclasspath/a:{}", dir.join("pkcs7-compat.jar").display()))
            .arg("-Dfile.encoding=UTF-8")
            .arg("-cp")
            .arg(&cp)
            .arg("com.sleettv.guardhost.GuardHost")
            .arg("--port")
            .arg(port.to_string())
            .arg("--token")
            .arg("test-token")
            .arg("--cache")
            .arg(&cache)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .expect("spawn GuardRuntime host");
        let mut up = false;
        for _ in 0..120 {
            if let Ok(Some(_)) = child.try_wait() {
                break;
            }
            if let Ok(mut s) = std::net::TcpStream::connect(("127.0.0.1", port)) {
                let _ = s.write_all(b"{\"cmd\":\"ping\",\"token\":\"test-token\"}\n");
                let mut line = String::new();
                if let Ok(mut r) = s.try_clone() {
                    let _ = BufReader::new(&mut r).read_line(&mut line);
                }
                if line.contains("pong") {
                    up = true;
                    break;
                }
            }
            std::thread::sleep(Duration::from_millis(250));
        }
        let _ = child.kill();
        let _ = child.wait();
        let _ = std::fs::remove_dir_all(&base);
        assert!(up, "GuardRuntime host did not answer ping");
    }

    #[test]
    fn md5_matches_known_vectors() {
        assert_eq!(md5_hex(b""), "d41d8cd98f00b204e9800998ecf8427e");
        assert_eq!(md5_hex(b"abc"), "900150983cd24fb0d6963f7d28e17f72");
        assert_eq!(md5_hex(b"The quick brown fox jumps over the lazy dog"), "9e107d9d372bb6826bd81d3542a419d6");
    }

    #[test]
    fn unwraps_tvbox_local_proxy() {
        let raw = r#"{"parse":0,"url":"http://127.0.0.1:-1/proxy?do=m3u8&url=https%3A%2F%2Fcdn.example.com%2Fa%2Findex.m3u8&headers=VXNlci1BZ2VudDpNb3ppbGxh&seg=1"}"#;
        let out = unwrap_player_result(raw).unwrap();
        assert_eq!(out.url, "https://cdn.example.com/a/index.m3u8");
        assert_eq!(out.headers.len(), 1);
        assert_eq!(out.headers[0].0, "User-Agent");
        assert_eq!(out.headers[0].1, "Mozilla");
    }

    #[test]
    fn parses_plugin_spec() {
        let (u, m) = parse_plugin_spec("https://x/y.jpg;md5;9d27dfc2e257edd2f1a0f34a115be155");
        assert_eq!(u, "https://x/y.jpg");
        assert_eq!(m.as_deref(), Some("9d27dfc2e257edd2f1a0f34a115be155"));
        let (u2, m2) = parse_plugin_spec("https://x/spider.jar");
        assert_eq!(u2, "https://x/spider.jar");
        assert!(m2.is_none());
    }

    #[test]
    fn resolves_spider_class_names() {
        assert_eq!(resolve_class_name("csp_DouDouGuard"), "com.github.catvod.spider.DouDouGuard");
        assert_eq!(resolve_class_name("spider_X"), "com.github.catvod.spider.X");
        assert_eq!(resolve_class_name("com.foo.Bar"), "com.foo.Bar");
    }

    #[test]
    fn picks_real_url_from_label_url_array() {
        // BiliGuard returns ["清晰 480P", "http://127.0.0.1:-1/proxy?do=bili&...", "流畅 360P", ...]
        let raw = r#"{"parse":0,"jx":0,"url":["清晰 480P","http://127.0.0.1:-1/proxy?do=bili&aid=1&cid=2&qn=32&type=mpd","流畅 360P","http://127.0.0.1:-1/proxy?do=bili&aid=1&cid=2&qn=16&type=mpd"]}"#;
        let out = unwrap_player_result(raw).unwrap();
        assert_eq!(out.url, "http://127.0.0.1:-1/proxy?do=bili&aid=1&cid=2&qn=32&type=mpd");
        let q = local_proxy_query(&out.url).unwrap();
        assert_eq!(q.get("do").map(|s| s.as_str()), Some("bili"));
        assert_eq!(q.get("cid").map(|s| s.as_str()), Some("2"));
    }
}
