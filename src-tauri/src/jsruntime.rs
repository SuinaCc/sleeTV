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
use crate::scheduler::{self, PriorityCell, SchedKind};
use crate::spider::{self, PlayerOutcome};
use crate::util::*;
use serde_json::{json, Value};
use std::collections::{HashMap, VecDeque};
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicBool, AtomicI64, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tokio::sync::oneshot;

const MAX_WORKERS: usize = 6;
const WORKER_IDLE_MS: i64 = 5 * 60 * 1000;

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

// ---------------------------------------------------------------------------
// Persistent per-site Node worker pool
// ---------------------------------------------------------------------------

struct ProcState {
    child: Child,
    stdin: Option<ChildStdin>,
}

enum WorkerCallErr {
    Timeout,
    Other(String),
}

struct Worker {
    state: Mutex<ProcState>,
    pending: Arc<Mutex<HashMap<u64, oneshot::Sender<Result<Value, String>>>>>,
    stderr_tail: Arc<Mutex<VecDeque<String>>>,
    call_lock: tokio::sync::Mutex<()>,
    last_used_ms: AtomicI64,
    closed: Arc<AtomicBool>,
}

fn stderr_hint(tail: &Arc<Mutex<VecDeque<String>>>) -> String {
    let t = tail.lock().unwrap();
    let text = t.iter().rev().take(5).cloned().collect::<Vec<_>>().into_iter().rev().collect::<Vec<_>>().join(" | ");
    truncate(&text, 300)
}

impl Worker {
    fn is_closed(&self) -> bool {
        self.closed.load(Ordering::SeqCst)
    }

    fn touch(&self) {
        self.last_used_ms.store(now_ms(), Ordering::Relaxed);
    }

    fn last_used(&self) -> i64 {
        self.last_used_ms.load(Ordering::Relaxed)
    }

    fn kill(&self) {
        if self.closed.swap(true, Ordering::SeqCst) {
            return;
        }
        {
            let mut st = self.state.lock().unwrap();
            let _ = st.stdin.take();
            let _ = st.child.kill();
            let _ = st.child.wait();
        }
        let mut p = self.pending.lock().unwrap();
        for (_, tx) in p.drain() {
            let _ = tx.send(Err("JS worker 已终止".to_string()));
        }
    }

    async fn call(&self, id: u64, line: &str, timeout: Duration) -> Result<Value, WorkerCallErr> {
        let _guard = self.call_lock.lock().await;
        if self.is_closed() {
            return Err(WorkerCallErr::Other("JS worker 已关闭".to_string()));
        }
        let (tx, rx) = oneshot::channel();
        self.pending.lock().unwrap().insert(id, tx);
        let write_res = {
            let mut st = self.state.lock().unwrap();
            match st.stdin.as_mut() {
                Some(stdin) => stdin
                    .write_all(line.as_bytes())
                    .and_then(|_| stdin.write_all(b"\n"))
                    .and_then(|_| stdin.flush()),
                None => Err(std::io::Error::new(std::io::ErrorKind::BrokenPipe, "stdin 已关闭")),
            }
        };
        if let Err(e) = write_res {
            self.pending.lock().unwrap().remove(&id);
            self.kill();
            return Err(WorkerCallErr::Other(format!("JS worker 写入失败：{}", e)));
        }
        self.touch();
        match tokio::time::timeout(timeout, rx).await {
            Err(_) => {
                self.pending.lock().unwrap().remove(&id);
                // A hung rule script cannot be preempted; kill the process so the
                // request id is never reused and the next call starts fresh.
                self.kill();
                Err(WorkerCallErr::Timeout)
            }
            Ok(Err(_)) => {
                let hint = stderr_hint(&self.stderr_tail);
                Err(WorkerCallErr::Other(if hint.is_empty() { "JS worker 已退出".to_string() } else { format!("JS worker 已退出：{}", hint) }))
            }
            Ok(Ok(Ok(v))) => Ok(v),
            Ok(Ok(Err(e))) => Err(WorkerCallErr::Other(e)),
        }
    }
}

fn spawn_worker(node: &str, host: &Path, data_dir: &Path, site_key: &str) -> Result<Arc<Worker>, String> {
    let mut cmd = hidden_command(node);
    cmd.arg(host)
        .arg("--worker")
        .arg(format!("--siteKey={}", site_key))
        .arg(format!("--dataDir={}", data_dir.to_string_lossy()))
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    let mut child = cmd.spawn().map_err(|e| format!("无法启动 node worker：{}", e))?;
    let stdin = child.stdin.take();
    let stdout = child.stdout.take().ok_or_else(|| "无法获取 JS worker stdout".to_string())?;
    let stderr = child.stderr.take();
    let pending: Arc<Mutex<HashMap<u64, oneshot::Sender<Result<Value, String>>>>> = Arc::new(Mutex::new(HashMap::new()));
    let stderr_tail = Arc::new(Mutex::new(VecDeque::new()));
    let closed = Arc::new(AtomicBool::new(false));

    if let Some(se) = stderr {
        let tail = stderr_tail.clone();
        std::thread::spawn(move || {
            let reader = BufReader::new(se);
            for line in reader.lines().map_while(Result::ok) {
                let mut t = tail.lock().unwrap();
                if t.len() >= 40 {
                    t.pop_front();
                }
                t.push_back(line.chars().take(500).collect());
            }
        });
    }
    {
        let pending2 = pending.clone();
        let closed2 = closed.clone();
        let tail2 = stderr_tail.clone();
        std::thread::spawn(move || {
            let reader = BufReader::new(stdout);
            for line in reader.lines().map_while(Result::ok) {
                let text = line.trim();
                if text.is_empty() {
                    continue;
                }
                let Ok(v) = serde_json::from_str::<Value>(text) else {
                    let mut t = tail2.lock().unwrap();
                    if t.len() >= 40 {
                        t.pop_front();
                    }
                    t.push_back(format!("stdout: {}", text.chars().take(300).collect::<String>()));
                    continue;
                };
                if let Some(id) = v.get("id").and_then(|x| x.as_u64()) {
                    if let Some(tx) = pending2.lock().unwrap().remove(&id) {
                        let _ = tx.send(Ok(v));
                    }
                }
            }
            closed2.store(true, Ordering::SeqCst);
            let hint = stderr_hint(&tail2);
            let msg = if hint.is_empty() { "JS worker 已退出".to_string() } else { format!("JS worker 已退出：{}", hint) };
            let mut p = pending2.lock().unwrap();
            for (_, tx) in p.drain() {
                let _ = tx.send(Err(msg.clone()));
            }
        });
    }

    Ok(Arc::new(Worker {
        state: Mutex::new(ProcState { child, stdin }),
        pending,
        stderr_tail,
        call_lock: tokio::sync::Mutex::new(()),
        last_used_ms: AtomicI64::new(now_ms()),
        closed,
    }))
}

/// Pool of persistent `node host.cjs --worker` processes keyed by site + rule.
/// One worker handles one rule script at a time; a hung call is killed and
/// evicted so the protocol never desynchronises.
pub struct WorkerPool {
    workers: Mutex<HashMap<String, Arc<Worker>>>,
    next_id: AtomicU64,
}

impl WorkerPool {
    pub fn new() -> Self {
        Self {
            workers: Mutex::new(HashMap::new()),
            next_id: AtomicU64::new(1),
        }
    }

    fn next_id(&self) -> u64 {
        self.next_id.fetch_add(1, Ordering::Relaxed)
    }

    pub fn kill_all(&self) {
        let list: Vec<Arc<Worker>> = {
            let mut m = self.workers.lock().unwrap();
            m.drain().map(|(_, w)| w).collect()
        };
        for w in list {
            w.kill();
        }
    }

    fn remove(&self, key: &str, worker: &Arc<Worker>) {
        let mut m = self.workers.lock().unwrap();
        if let Some(cur) = m.get(key) {
            if Arc::ptr_eq(cur, worker) {
                m.remove(key);
            }
        }
    }

    fn count(&self) -> usize {
        self.workers.lock().unwrap().len()
    }

    async fn acquire(
        &self,
        key: &str,
        node: &str,
        host: &Path,
        data_dir: &Path,
        site_key: &str,
    ) -> Result<Arc<Worker>, String> {
        {
            let existing = self.workers.lock().unwrap().get(key).cloned();
            if let Some(w) = existing {
                if !w.is_closed() {
                    w.touch();
                    return Ok(w);
                }
                self.remove(key, &w);
            }
        }
        let mut to_kill: Vec<Arc<Worker>> = Vec::new();
        {
            let mut m = self.workers.lock().unwrap();
            let now = now_ms();
            let stale: Vec<String> = m
                .iter()
                .filter(|(_, w)| w.is_closed() || now.saturating_sub(w.last_used()) > WORKER_IDLE_MS)
                .map(|(k, _)| k.clone())
                .collect();
            for k in stale {
                if let Some(w) = m.remove(&k) {
                    to_kill.push(w);
                }
            }
            while m.len() >= MAX_WORKERS {
                let victim = m.iter().min_by_key(|(_, w)| w.last_used()).map(|(k, w)| (k.clone(), w.clone()));
                match victim {
                    Some((k, w)) => {
                        m.remove(&k);
                        to_kill.push(w);
                    }
                    None => break,
                }
            }
        }
        for w in to_kill {
            w.kill();
        }
        let fresh = spawn_worker(node, host, data_dir, site_key)?;
        let mut m = self.workers.lock().unwrap();
        if let Some(existing) = m.get(key).cloned() {
            if !existing.is_closed() {
                drop(m);
                fresh.kill();
                existing.touch();
                return Ok(existing);
            }
        }
        m.insert(key.to_string(), fresh.clone());
        Ok(fresh)
    }

    pub fn stats(&self) -> Value {
        let m = self.workers.lock().unwrap();
        let alive = m.values().filter(|w| !w.is_closed()).count();
        json!({ "workers": m.len(), "alive": alive, "max": MAX_WORKERS })
    }
}

impl Default for WorkerPool {
    fn default() -> Self {
        Self::new()
    }
}

fn worker_enabled() -> bool {
    std::env::var("SLEETV_JS_WORKER").map(|v| v.trim() != "0").unwrap_or(true)
}

enum CallOutcome {
    Response(Value),
    Timeout,
    Failed(String),
}

async fn call_worker(
    core: &Arc<AppCore>,
    node: &str,
    host: &Path,
    rule: &Path,
    ctx: &SiteCtx,
    data_dir: &Path,
    method: &str,
    args: Value,
    timeout: Duration,
) -> CallOutcome {
    let key = format!("{}:{}:{}", ctx.site_id, ctx.site_key, rule.to_string_lossy());
    let worker = match core.js_workers.acquire(&key, node, host, data_dir, &ctx.site_key).await {
        Ok(w) => w,
        Err(e) => return CallOutcome::Failed(e),
    };
    let id = core.js_workers.next_id();
    let req = json!({
        "id": id,
        "method": method,
        "ruleFile": rule.to_string_lossy(),
        "args": args,
    });
    let line = match serde_json::to_string(&req) {
        Ok(s) => s,
        Err(e) => return CallOutcome::Failed(e.to_string()),
    };
    match worker.call(id, &line, timeout).await {
        Ok(v) => CallOutcome::Response(v),
        Err(WorkerCallErr::Timeout) => {
            core.js_workers.remove(&key, &worker);
            CallOutcome::Timeout
        }
        Err(WorkerCallErr::Other(e)) => {
            if worker.is_closed() {
                core.js_workers.remove(&key, &worker);
            }
            CallOutcome::Failed(e)
        }
    }
}

fn parse_js_response(text: &str) -> AppResult<String> {
    let v: Value = serde_json::from_str(text.trim()).map_err(|e| {
        IpcError::new(codes::PARSE_ERROR, format!("JS 运行时返回非 JSON：{}（{}）", e, truncate(text.trim(), 160)))
    })?;
    parse_js_value(v)
}

fn parse_js_value(v: Value) -> AppResult<String> {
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

async fn call_js_prio(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    method: &str,
    args: Value,
    timeout: Duration,
    prio: &PriorityCell,
    group: Option<&str>,
) -> AppResult<String> {
    let _permit = core
        .scheduler
        .acquire(SchedKind::Js, ctx.site_id, prio.clone(), group.map(|s| s.to_string()))
        .await?;
    let node = detect_node(core).ok_or_else(node_missing_err)?;
    let dir = ensure_runtime_files(core)?;
    let rule = rule_file(core, ctx).await?;
    let data_dir = core.dir.join("js_runtime").join("data");
    let _ = std::fs::create_dir_all(&data_dir);
    let host = dir.join("host.cjs");

    if worker_enabled() {
        match call_worker(core, &node, &host, &rule, ctx, &data_dir, method, args.clone(), timeout).await {
            CallOutcome::Response(v) => return parse_js_value(v),
            CallOutcome::Timeout => return Err(IpcError::new(codes::TIMEOUT, "JS Spider 执行超时")),
            CallOutcome::Failed(e) => {
                return Err(IpcError::new(codes::UPSTREAM_ERROR, format!("JS Spider 执行失败：{}", truncate(&e, 400))));
            }
        }
    }

    let req = json!({
        "method": method,
        "ruleFile": rule.to_string_lossy(),
        "dataDir": data_dir.to_string_lossy(),
        "siteKey": ctx.site_key,
        "args": args,
    });
    let req_json = serde_json::to_string(&req).map_err(|e| IpcError::new(codes::BAD_REQUEST, e.to_string()))?;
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
    parse_js_response(&text)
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

fn browse_cell() -> PriorityCell {
    scheduler::priority_cell(scheduler::PRIO_BROWSE)
}

pub async fn probe_prio(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    prio: &PriorityCell,
    group: Option<&str>,
) -> AppResult<(usize, Option<String>)> {
    let raw = call_js_prio(core, ctx, "homeContent", json!([true]), Duration::from_secs(45), prio, group).await?;
    let (cats, _) = spider::parse_home(&raw)?;
    let node = detect_node(core).map(|_| format!("node {}", node_version(core).unwrap_or_default())).unwrap_or_default();
    Ok((cats.len(), Some(format!("drpy2 JS 运行时（{}）", node.trim()))))
}

pub async fn probe(core: &Arc<AppCore>, ctx: &SiteCtx) -> AppResult<(usize, Option<String>)> {
    let p = browse_cell();
    probe_prio(core, ctx, &p, None).await
}

pub async fn categories_prio(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    prio: &PriorityCell,
    group: Option<&str>,
) -> AppResult<Vec<Category>> {
    let raw = call_js_prio(core, ctx, "homeContent", json!([true]), Duration::from_secs(45), prio, group).await?;
    let (cats, _) = spider::parse_home(&raw)?;
    Ok(cats)
}

pub async fn categories(core: &Arc<AppCore>, ctx: &SiteCtx) -> AppResult<Vec<Category>> {
    let p = browse_cell();
    categories_prio(core, ctx, &p, None).await
}

#[allow(clippy::too_many_arguments)]
pub async fn list_prio(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    tid: &str,
    page: u32,
    page_size: u32,
    prio: &PriorityCell,
    group: Option<&str>,
) -> AppResult<(Vec<MediaItem>, u32, u64, bool)> {
    let raw = call_js_prio(core, ctx, "categoryContent", json!([tid, page.to_string(), true, {}]), Duration::from_secs(45), prio, group).await?;
    let l = spider::parse_list(&raw, ctx)?;
    let n = l.items.len() as u32;
    let pc = l.page_count.unwrap_or(if n >= page_size { page + 1 } else { page });
    let has_more = l.page_count.map(|p| page < p).unwrap_or(n >= page_size);
    Ok((l.items, pc, l.total, has_more))
}

pub async fn list(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    tid: &str,
    page: u32,
    page_size: u32,
) -> AppResult<(Vec<MediaItem>, u32, u64, bool)> {
    let p = browse_cell();
    list_prio(core, ctx, tid, page, page_size, &p, None).await
}

pub async fn search_prio(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    keyword: &str,
    page: u32,
    prio: &PriorityCell,
    group: Option<&str>,
) -> AppResult<Vec<MediaItem>> {
    let raw = call_js_prio(core, ctx, "searchContent", json!([keyword, false, page.to_string()]), Duration::from_secs(14), prio, group).await?;
    let l = spider::parse_list(&raw, ctx)?;
    Ok(l.items.into_iter().filter(|i| !i.title.trim().is_empty() && i.key.trim() != "@@@@").collect())
}

pub async fn search(core: &Arc<AppCore>, ctx: &SiteCtx, keyword: &str, page: u32) -> AppResult<Vec<MediaItem>> {
    let p = browse_cell();
    search_prio(core, ctx, keyword, page, &p, None).await
}

pub async fn detail_prio(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    key: &str,
    title: &str,
    prio: &PriorityCell,
    group: Option<&str>,
) -> AppResult<Detail> {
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
    let raw = call_js_prio(core, ctx, "detailContent", json!([[key]]), Duration::from_secs(45), prio, group).await?;
    spider::parse_detail(&raw, ctx, &fallback)
}

pub async fn detail(core: &Arc<AppCore>, ctx: &SiteCtx, key: &str, title: &str) -> AppResult<Detail> {
    let p = browse_cell();
    detail_prio(core, ctx, key, title, &p, None).await
}

pub async fn player_prio(
    core: &Arc<AppCore>,
    ctx: &SiteCtx,
    flag: &str,
    id: &str,
    prio: &PriorityCell,
    group: Option<&str>,
) -> AppResult<PlayerOutcome> {
    let raw = call_js_prio(core, ctx, "playerContent", json!([flag, id, []]), Duration::from_secs(60), prio, group).await?;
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

pub async fn player(core: &Arc<AppCore>, ctx: &SiteCtx, flag: &str, id: &str) -> AppResult<PlayerOutcome> {
    let p = browse_cell();
    player_prio(core, ctx, flag, id, &p, None).await
}
