use crate::adapters::{self, SiteCtx};
use crate::core::{ensure_compliance, os_version_string, webview2_version_string, AppCore};
use crate::db;
use crate::error::{codes, normalize_result, AppResult, IpcError, Resp};
use crate::media;
use crate::model::*;
use crate::jsruntime;
use crate::net::{self, Zone};
use crate::proxy;
use crate::spider::{self, SiteRuntime};
use crate::util::*;
use rusqlite::{params, params_from_iter, OptionalExtension};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tauri::State;
use tokio::task::JoinSet;

type CoreState<'a> = State<'a, Arc<AppCore>>;

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

fn load_ctx(core: &AppCore, site_id: i64) -> AppResult<SiteCtx> {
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
    Ok(ctx)
}

fn is_cancelled(core: &AppCore, request_id: &str) -> bool {
    if request_id.is_empty() {
        return false;
    }
    core.caches.lock().unwrap().is_cancelled(request_id)
}

fn config_changed_payload(conn: &rusqlite::Connection) -> Value {
    let active = db::get_setting_i64(conn, "active_source_id", 0);
    let (site_count, unavailable_site_count) = match db::get_source(conn, active) {
        Some(s) => (s.site_count, s.unavailable_site_count),
        None => (0, 0),
    };
    json!({
        "active_config_source_id": active,
        "site_count": site_count,
        "unavailable_site_count": unavailable_site_count,
    })
}

fn derive_source_name(source_type: &str, location: &str) -> String {
    let loc = location.trim();
    if source_type == "local" {
        if let Some(stem) = Path::new(loc).file_stem().and_then(|s| s.to_str()) {
            if !stem.trim().is_empty() {
                return stem.trim().chars().take(60).collect();
            }
        }
    } else if let Ok(u) = url::Url::parse(loc) {
        if let Some(host) = u.host_str() {
            if !host.is_empty() {
                return host.chars().take(60).collect();
            }
        }
    }
    "配置仓库".to_string()
}

fn unique_source_name(conn: &rusqlite::Connection, base: &str) -> String {
    let exists = |n: &str| -> bool {
        conn.query_row("SELECT 1 FROM config_source WHERE name = ?1", params![n], |_| Ok(())).optional().ok().flatten().is_some()
    };
    if !exists(base) {
        return base.to_string();
    }
    for i in 2..=999 {
        let candidate = format!("{} ({})", base, i);
        if !exists(&candidate) {
            return candidate;
        }
    }
    format!("{} ({})", base, now_ms())
}

fn clean_parse_error(failures: &[ParseFailure]) -> Option<String> {
    if failures.is_empty() {
        return None;
    }
    let parts: Vec<String> = failures
        .iter()
        .take(8)
        .map(|f| {
            let who = if !f.name.is_empty() { f.name.clone() } else { f.field.clone() };
            format!("{}：{}（{}）", who, f.message, f.field)
        })
        .collect();
    Some(truncate(&parts.join("；"), 900))
}

async fn load_config_text(core: &Arc<AppCore>, source_type: &str, location: &str, tls_ack: bool) -> AppResult<String> {
    let loc = location.trim();
    if loc.is_empty() {
        return Err(IpcError::new(codes::INVALID_PARAM, "请提供配置文件路径或 URL"));
    }
    match source_type {
        "local" => {
            let path = Path::new(loc);
            if !path.is_file() {
                return Err(IpcError::new(codes::BAD_REQUEST, format!("本地配置文件不存在：{}", loc)));
            }
            let meta = std::fs::metadata(path).map_err(|e| IpcError::new(codes::BAD_REQUEST, format!("无法读取文件：{}", e)))?;
            if meta.len() > 16 * 1024 * 1024 {
                return Err(IpcError::new(codes::BAD_REQUEST, "配置文件超过 16MB 限制"));
            }
            // Use the same lossy UTF-8 conversion as the URL path: some TVBox configs are
            // served as a JPEG/PNG image with a base64 JSON payload appended, so the raw
            // bytes are not valid UTF-8. `adapters::extract_embedded_base64_json` scans
            // the text for the payload regardless of the binary prefix.
            let bytes = std::fs::read(path).map_err(|e| IpcError::new(codes::BAD_REQUEST, format!("无法读取文件：{}", e)))?;
            Ok(String::from_utf8_lossy(&bytes).into_owned())
        }
        "url" => {
            let ua = net::default_ua(core).await;
            let fetched = net::fetch_bytes(
                core,
                loc,
                Zone::ConfigMetadata,
                &[],
                &ua,
                Duration::from_secs(10),
                16 * 1024 * 1024,
                tls_ack,
                None,
            )
            .await?;
            Ok(fetched.text())
        }
        _ => Err(IpcError::new(codes::INVALID_PARAM, "source_type 只能是 local 或 url")),
    }
}

async fn import_source_inner(
    core: &Arc<AppCore>,
    source_type: &str,
    location: &str,
    name: Option<String>,
    tls_ack: bool,
    request_id: &str,
    existing_id: Option<i64>,
) -> AppResult<ConfigSourceImportResult> {
    ensure_compliance(core)?;
    let source_type = source_type.trim().to_ascii_lowercase();
    if source_type != "local" && source_type != "url" {
        return Err(IpcError::new(codes::INVALID_PARAM, "source_type 只能是 local 或 url"));
    }
    let location = location.trim().to_string();
    if location.is_empty() {
        return Err(IpcError::new(codes::INVALID_PARAM, "请提供配置文件路径或 URL"));
    }
    let progress_id = existing_id.unwrap_or(0);
    core.emit(
        "config:import-progress",
        json!({ "config_source_id": progress_id, "phase": "fetch", "percent": 10, "request_id": request_id }),
    );
    if is_cancelled(core, request_id) {
        return Err(IpcError::new(codes::CANCELLED, "已取消"));
    }
    let text = match load_config_text(core, &source_type, &location, tls_ack).await {
        Ok(t) => t,
        Err(e) => {
            if let Some(id) = existing_id {
                let conn = core.db.lock().unwrap();
                let _ = conn.execute(
                    "UPDATE config_source SET parse_status = 'failed', parse_error = ?1 WHERE id = ?2",
                    params![truncate(&e.message, 500), id],
                );
                let payload = config_changed_payload(&conn);
                drop(conn);
                core.emit("config:changed", payload);
            }
            return Err(e);
        }
    };
    if is_cancelled(core, request_id) {
        return Err(IpcError::new(codes::CANCELLED, "已取消"));
    }
    core.emit(
        "config:import-progress",
        json!({ "config_source_id": progress_id, "phase": "parse", "percent": 55, "request_id": request_id }),
    );
    let value = adapters::parse_json_with_location(&text)?;
    let parsed = adapters::parse_config(value);
    if parsed.sites.is_empty() && parsed.lives.is_empty() {
        if !parsed.failures.is_empty() {
            let msg = clean_parse_error(&parsed.failures).unwrap_or_else(|| "配置解析失败".to_string());
            return Err(IpcError::with_meta(codes::BAD_REQUEST, format!("没有可用的站点：{}", msg), json!({ "failures": parsed.failures })));
        }
        return Err(IpcError::new(codes::BAD_REQUEST, "配置中未找到 sites 或 lives 字段，请确认这是声明式配置 JSON"));
    }
    let site_count = parsed.sites.len() as i64;
    let unavailable_count = parsed.sites.iter().filter(|s| !s.available).count() as i64;
    let parse_status = if parsed.failures.is_empty() { "ok" } else { "partial" };
    let parse_error = clean_parse_error(&parsed.failures).unwrap_or_default();
    let raw_json = parsed.raw.to_string();

    let mut conn = core.db.lock().unwrap();
    let resolved_name: String;
    let source_id: i64;
    {
        let tx = conn.transaction().map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        if let Some(id) = existing_id {
            let Some(existing) = db::get_source(&tx, id) else {
                return Err(IpcError::new(codes::NOT_FOUND, "配置仓库不存在"));
            };
            resolved_name = existing.name;
            source_id = id;
            let tls_value = if tls_ack { 1 } else { if existing.tls_risk_acknowledged { 1 } else { 0 } };
            tx.execute(
                "UPDATE config_source SET source_type = ?1, location = ?2, raw_json = ?3, parse_status = ?4, parse_error = ?5, site_count = ?6, unavailable_site_count = ?7, last_refresh_at = ?8, tls_risk_acknowledged = ?9 WHERE id = ?10",
                params![source_type, location, raw_json, parse_status, parse_error, site_count, unavailable_count, now_ts(), tls_value, id],
            )
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        } else {
            let base = match name.as_deref().map(|s| s.trim()).filter(|s| !s.is_empty()) {
                Some(n) => {
                    if n.chars().count() > 80 {
                        return Err(IpcError::new(codes::INVALID_PARAM, "仓库名称不能超过 80 个字符"));
                    }
                    let dup: Option<i64> = tx.query_row("SELECT id FROM config_source WHERE name = ?1", params![n], |r| r.get(0)).optional().ok().flatten();
                    if dup.is_some() {
                        return Err(IpcError::new(codes::DUPLICATE_NAME, format!("已存在同名配置仓库「{}」，请修改名称", n)));
                    }
                    n.to_string()
                }
                None => unique_source_name(&tx, &derive_source_name(&source_type, &location)),
            };
            resolved_name = base;
            let next_order: i64 = tx.query_row("SELECT COALESCE(MAX(sort_order), 0) + 1 FROM config_source", [], |r| r.get(0)).unwrap_or(1);
            tx.execute(
                "INSERT INTO config_source (name, source_type, location, raw_json, enabled, sort_order, parse_status, parse_error, site_count, unavailable_site_count, last_refresh_at, tls_risk_acknowledged, created_at) VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
                params![resolved_name, source_type, location, raw_json, next_order, parse_status, parse_error, site_count, unavailable_count, now_ts(), if tls_ack { 1 } else { 0 }, now_ts()],
            )
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            source_id = tx.last_insert_rowid();
        }

        // Upsert sites by (config_source_id, key): keeps ids and per-site toggles across refreshes.
        let mut seen: HashSet<String> = HashSet::new();
        for (i, s) in parsed.sites.iter().enumerate() {
            seen.insert(s.key.clone());
            let existing: Option<i64> = tx
                .query_row("SELECT id FROM site WHERE config_source_id = ?1 AND key = ?2", params![source_id, s.key], |r| r.get(0))
                .optional()
                .ok()
                .flatten();
            match existing {
                Some(sid) => {
                    tx.execute(
                        "UPDATE site SET name = ?1, category_type = 'vod', api_url = ?2, api_type = ?3, searchable = ?4, filterable = ?5, headers_json = ?6, ext = ?7, jar = ?8, spider = ?9, android_only_fields_ignored = ?10, available = ?11, unavailable_reason = ?12, sort_order = ?13 WHERE id = ?14",
                        params![
                            s.name,
                            s.api_url,
                            s.api_type,
                            s.searchable as i64,
                            s.filterable as i64,
                            s.headers_json,
                            s.ext,
                            s.jar,
                            s.spider,
                            s.android_only_fields_ignored as i64,
                            s.available as i64,
                            s.unavailable_reason,
                            i as i64,
                            sid
                        ],
                    )
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                }
                None => {
                    tx.execute(
                        "INSERT INTO site (config_source_id, key, name, category_type, api_url, api_type, searchable, filterable, headers_json, ext, jar, spider, android_only_fields_ignored, available, unavailable_reason, enabled, sort_order) VALUES (?1, ?2, ?3, 'vod', ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, 1, ?15)",
                        params![
                            source_id,
                            s.key,
                            s.name,
                            s.api_url,
                            s.api_type,
                            s.searchable as i64,
                            s.filterable as i64,
                            s.headers_json,
                            s.ext,
                            s.jar,
                            s.spider,
                            s.android_only_fields_ignored as i64,
                            s.available as i64,
                            s.unavailable_reason,
                            i as i64
                        ],
                    )
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                }
            }
        }
        let old_keys: Vec<(i64, String)> = {
            let mut stmt = tx.prepare("SELECT id, key FROM site WHERE config_source_id = ?1").map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            let rows = stmt
                .query_map(params![source_id], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?)))
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            rows.flatten().collect()
        };
        for (sid, key) in old_keys {
            if !seen.contains(&key) {
                tx.execute("DELETE FROM site WHERE id = ?1", params![sid]).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            }
        }

        // Live declarations: create pending live sources for `lives` entries not yet registered.
        for live in &parsed.lives {
            let exists: Option<i64> = tx
                .query_row(
                    "SELECT id FROM live_source WHERE config_source_id = ?1 AND location = ?2",
                    params![source_id, live.url],
                    |r| r.get(0),
                )
                .optional()
                .ok()
                .flatten();
            if exists.is_none() {
                tx.execute(
                    "INSERT INTO live_source (name, source_type, location, enabled, config_source_id, created_at) VALUES (?1, 'url', ?2, 1, ?3, ?4)",
                    params![live.name, live.url, source_id, now_ts()],
                )
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            }
        }

        tx.commit().map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
    }

    // Activate the first imported source automatically.
    let current_active = db::get_setting_i64(&conn, "active_source_id", 0);
    let active_exists = db::get_source(&conn, current_active).is_some();
    if current_active == 0 || !active_exists {
        let _ = db::set_setting_raw(&conn, "active_source_id", &source_id.to_string());
        let _ = db::set_setting_raw(&conn, "active_site_id", "0");
    }
    let payload = config_changed_payload(&conn);
    let source_view = db::get_source(&conn, source_id).ok_or_else(|| IpcError::new(codes::DB_ERROR, "读取配置仓库失败"))?;
    let sites = db::list_sites(&conn, Some(source_id));
    let live_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM live_source WHERE config_source_id = ?1", params![source_id], |r| r.get(0))
        .unwrap_or(0);

    let _ = resolved_name;
    // Release the DB guard BEFORE core.track(): track() locks core.db again on
    // this same thread, and std::sync::Mutex is not reentrant -> deadlock.
    drop(conn);
    core.emit("config:import-progress", json!({ "config_source_id": source_id, "phase": "done", "percent": 100, "request_id": request_id }));
    let event_name = if existing_id.is_some() { "config_refresh" } else { "config_import" };
    core.track(
        event_name,
        &short_hash(&location),
        "",
        json!({ "source_type": source_type, "site_count": site_count, "unavailable_site_count": unavailable_count, "parse_failure_count": parsed.failures.len(), "live_count": live_count }),
    );
    core.emit("config:changed", payload);
    Ok(ConfigSourceImportResult {
        config_source: source_view,
        sites,
        failures: parsed.failures,
        site_count: parsed.sites.len(),
        unavailable_site_count: unavailable_count as usize,
        live_count: live_count as usize,
    })
}

// ---------------------------------------------------------------------------
// Compliance & session
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn compliance_status(core: CoreState<'_>) -> Resp<ComplianceStatus> {
    let conn = core.db.lock().unwrap();
    let confirmed = db::compliance_confirmed(&conn);
    let confirmed_at = db::get_setting_json(&conn, "compliance_confirmed_at").and_then(|v| v.as_i64());
    Resp::ok(ComplianceStatus { confirmed, version: db::COMPLIANCE_VERSION.to_string(), confirmed_at })
}

#[tauri::command]
pub fn compliance_confirm(core: CoreState<'_>, accepted: bool) -> Resp<Value> {
    let conn = core.db.lock().unwrap();
    if accepted {
        let _ = db::set_setting_raw(&conn, "compliance_confirmed", "true");
        let _ = db::set_setting_raw(&conn, "compliance_version", &json!(db::COMPLIANCE_VERSION).to_string());
        let _ = db::set_setting_raw(&conn, "compliance_confirmed_at", &now_ts().to_string());
    }
    db::track_event(&conn, "compliance_confirm", "", "", &json!({ "accepted": accepted, "version": db::COMPLIANCE_VERSION }));
    let confirmed = db::compliance_confirmed(&conn);
    Resp::ok(json!({ "confirmed": confirmed }))
}

#[tauri::command]
pub fn session_start(core: CoreState<'_>) -> Resp<SessionInfo> {
    Resp::ok(core.session.lock().unwrap().clone())
}

#[tauri::command]
pub fn session_clean_exit(core: CoreState<'_>, session_id: Option<String>) -> Resp<Value> {
    let _ = session_id;
    core.clean_exit();
    Resp::ok(json!({ "ok": true }))
}

pub static ALLOW_CLOSE: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

#[tauri::command]
pub fn window_close_now(core: CoreState<'_>, app: tauri::AppHandle) -> Resp<Value> {
    core.clean_exit();
    ALLOW_CLOSE.store(true, std::sync::atomic::Ordering::SeqCst);
    use tauri::Manager;
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.close();
    }
    Resp::ok(json!({}))
}

// ---------------------------------------------------------------------------
// Config sources
// ---------------------------------------------------------------------------

#[tauri::command]
pub async fn config_source_import(
    core: CoreState<'_>,
    source_type: String,
    location: String,
    name: Option<String>,
    tls_risk_acknowledged: Option<bool>,
    request_id: Option<String>,
) -> Result<Resp<ConfigSourceImportResult>, IpcError> {
    let core = core.inner().clone();
    let rid = request_id.unwrap_or_default();
    Ok(normalize_result(import_source_inner(&core, &source_type, &location, name, tls_risk_acknowledged.unwrap_or(false), &rid, None).await))
}

#[tauri::command]
pub async fn config_source_refresh(core: CoreState<'_>, id: i64, request_id: Option<String>) -> Result<Resp<ConfigSourceImportResult>, IpcError> {
    let core = core.inner().clone();
    let rid = request_id.unwrap_or_default();
    let result = async {
        ensure_compliance(&core)?;
        let (source_type, location, tls_ack) = {
            let conn = core.db.lock().unwrap();
            let Some(s) = db::get_source(&conn, id) else {
                return Err(IpcError::new(codes::NOT_FOUND, "配置仓库不存在"));
            };
            (s.source_type, s.location, s.tls_risk_acknowledged)
        };
        import_source_inner(&core, &source_type, &location, None, tls_ack, &rid, Some(id)).await
    }
    .await;
    Ok(normalize_result(result))
}

#[tauri::command]
pub fn config_source_list(core: CoreState<'_>) -> Resp<Vec<ConfigSourceView>> {
    let core = core.inner();
    normalize_result((|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        Ok(db::list_sources(&conn))
    })())
}

#[tauri::command]
pub fn config_source_update(
    core: CoreState<'_>,
    id: i64,
    name: Option<String>,
    enabled: Option<bool>,
    sort_order: Option<i64>,
    tls_risk_acknowledged: Option<bool>,
) -> Resp<ConfigSourceView> {
    let core = core.inner();
    let result: AppResult<ConfigSourceView> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let Some(existing) = db::get_source(&conn, id) else {
            return Err(IpcError::new(codes::NOT_FOUND, "配置仓库不存在"));
        };
        if let Some(n) = name.as_deref().map(|s| s.trim()).filter(|s| !s.is_empty()) {
            if n != existing.name {
                if n.chars().count() > 80 {
                    return Err(IpcError::new(codes::INVALID_PARAM, "仓库名称不能超过 80 个字符"));
                }
                let dup: Option<i64> = conn
                    .query_row("SELECT id FROM config_source WHERE name = ?1 AND id != ?2", params![n, id], |r| r.get(0))
                    .optional()
                    .ok()
                    .flatten();
                if dup.is_some() {
                    return Err(IpcError::new(codes::DUPLICATE_NAME, format!("已存在同名配置仓库「{}」，请修改名称", n)));
                }
                conn.execute("UPDATE config_source SET name = ?1 WHERE id = ?2", params![n, id])
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            }
        }
        if let Some(e) = enabled {
            conn.execute("UPDATE config_source SET enabled = ?1 WHERE id = ?2", params![e as i64, id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        }
        if let Some(s) = sort_order {
            conn.execute("UPDATE config_source SET sort_order = ?1 WHERE id = ?2", params![s, id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        }
        if let Some(t) = tls_risk_acknowledged {
            conn.execute("UPDATE config_source SET tls_risk_acknowledged = ?1 WHERE id = ?2", params![t as i64, id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            if t && !existing.tls_risk_acknowledged {
                db::track_event(&conn, "tls_risk_ack", &short_hash(&existing.location), "", &json!({ "acknowledged": true }));
            }
        }
        // Keep the active pointer sane when a source is disabled.
        let active = db::get_setting_i64(&conn, "active_source_id", 0);
        let active_source = db::get_source(&conn, active);
        let active_invalid = match &active_source {
            Some(s) => !s.enabled,
            None => true,
        };
        if active_invalid {
            let next: Option<i64> = conn
                .query_row("SELECT id FROM config_source WHERE enabled = 1 ORDER BY sort_order ASC, id ASC LIMIT 1", [], |r| r.get(0))
                .optional()
                .ok()
                .flatten();
            let _ = db::set_setting_raw(&conn, "active_source_id", &next.unwrap_or(0).to_string());
            let _ = db::set_setting_raw(&conn, "active_site_id", "0");
        }
        let payload = config_changed_payload(&conn);
        let updated = db::get_source(&conn, id).ok_or_else(|| IpcError::new(codes::DB_ERROR, "读取配置仓库失败"))?;
        drop(conn);
        core.emit("config:changed", payload);
        Ok(updated)
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn config_source_delete(core: CoreState<'_>, id: i64) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        let mut conn = core.db.lock().unwrap();
        let Some(source) = db::get_source(&conn, id) else {
            return Err(IpcError::new(codes::NOT_FOUND, "配置仓库不存在"));
        };
        {
            let tx = conn.transaction().map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            let live_ids: Vec<i64> = {
                let mut stmt = tx.prepare("SELECT id FROM live_source WHERE config_source_id = ?1").map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                let rows = stmt
                    .query_map(params![id], |r| r.get::<_, i64>(0))
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                rows.flatten().collect()
            };
            for lid in live_ids {
                tx.execute("DELETE FROM live_channel WHERE live_source_id = ?1", params![lid])
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                tx.execute("DELETE FROM live_group WHERE live_source_id = ?1", params![lid])
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                tx.execute("DELETE FROM live_source WHERE id = ?1", params![lid])
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            }
            tx.execute("DELETE FROM site WHERE config_source_id = ?1", params![id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            tx.execute("DELETE FROM config_source WHERE id = ?1", params![id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            tx.commit().map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        }
        let active = db::get_setting_i64(&conn, "active_source_id", 0);
        let mut next_active: Option<i64> = None;
        let active_still_valid = db::get_source(&conn, active).map(|s| s.enabled).unwrap_or(false);
        if !active_still_valid {
            let next: Option<i64> = conn
                .query_row("SELECT id FROM config_source WHERE enabled = 1 ORDER BY sort_order ASC, id ASC LIMIT 1", [], |r| r.get(0))
                .optional()
                .ok()
                .flatten();
            next_active = next;
            let _ = db::set_setting_raw(&conn, "active_source_id", &next.unwrap_or(0).to_string());
            let _ = db::set_setting_raw(&conn, "active_site_id", "0");
        }
        let payload = config_changed_payload(&conn);
        drop(conn);
        core.track("config_delete", &short_hash(&source.location), "", json!({ "live_count": source.live_count }));
        core.emit("config:changed", payload);
        Ok(json!({ "next_active_id": next_active }))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn config_source_raw_json(core: CoreState<'_>, id: i64) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let raw: Option<String> = conn.query_row("SELECT raw_json FROM config_source WHERE id = ?1", params![id], |r| r.get(0)).optional().ok().flatten();
        match raw {
            Some(raw_json) => Ok(json!({ "raw_json": raw_json })),
            None => Err(IpcError::new(codes::NOT_FOUND, "配置仓库不存在")),
        }
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn site_list(core: CoreState<'_>, config_source_id: Option<i64>, include_disabled: Option<bool>) -> Resp<Vec<SiteView>> {
    let core = core.inner();
    let result: AppResult<Vec<SiteView>> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let sites = db::list_sites(&conn, config_source_id);
        if include_disabled.unwrap_or(false) {
            Ok(sites)
        } else {
            Ok(sites.into_iter().filter(|s| s.enabled).collect())
        }
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn site_update(core: CoreState<'_>, id: i64, enabled: Option<bool>, sort_order: Option<i64>) -> Resp<SiteView> {
    let core = core.inner();
    let result: AppResult<SiteView> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        if db::get_site(&conn, id).is_none() {
            return Err(IpcError::new(codes::NOT_FOUND, "站点不存在"));
        }
        if let Some(e) = enabled {
            conn.execute("UPDATE site SET enabled = ?1 WHERE id = ?2", params![e as i64, id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        }
        if let Some(s) = sort_order {
            conn.execute("UPDATE site SET sort_order = ?1 WHERE id = ?2", params![s, id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        }
        db::get_site(&conn, id).ok_or_else(|| IpcError::new(codes::DB_ERROR, "读取站点失败"))
    })();
    normalize_result(result)
}

#[tauri::command]
pub async fn site_probe(core: CoreState<'_>, id: i64, request_id: Option<String>) -> Result<Resp<Value>, IpcError> {
    let core = core.inner().clone();
    let result: AppResult<Value> = async {
        ensure_compliance(&core)?;
        let _ = request_id;
        {
            let conn = core.db.lock().unwrap();
            let Some((site, _source, _ctx)) = db::site_ctx(&conn, id) else {
                return Err(IpcError::new(codes::NOT_FOUND, "站点不存在"));
            };
            if !site.available && site.android_only_fields_ignored {
                return Ok(json!({ "available": false, "reason": site.unavailable_reason.unwrap_or_else(|| "Android 专有扩展不可用".into()), "latency_ms": 0 }));
            }
        }
        let ctx = match load_ctx(&core, id) {
            Ok(c) => c,
            Err(e) => {
                let conn = core.db.lock().unwrap();
                let _ = conn.execute("UPDATE site SET available = 0, unavailable_reason = ?1 WHERE id = ?2", params![truncate(&e.message, 200), id]);
                return Ok(json!({ "available": false, "reason": e.message, "latency_ms": 0 }));
            }
        };
        let started = Instant::now();
        let runtime_kind = match spider::runtime_of(&ctx) {
            SiteRuntime::Maccms => "maccms",
            SiteRuntime::JavaSpider => "android_spider",
            SiteRuntime::JsSpider => "js_spider",
            SiteRuntime::Unsupported(_) => "unsupported",
        };
        let outcome: AppResult<(usize, Option<String>)> = match spider::runtime_of(&ctx) {
            SiteRuntime::Maccms => {
                let res = net::site_api_get(&core, &ctx, &[("ac", "list"), ("pg", "1"), ("h", "1")], Duration::from_secs(8)).await;
                res.and_then(|data| adapters::parse_maccms_categories(&data).map(|c| (c.len(), None)))
            }
            SiteRuntime::JavaSpider => match spider::invoke(&core, &ctx, "homeContent", json!([true]), Duration::from_secs(25)).await {
                Ok(raw) => spider::parse_home(&raw).map(|(c, _)| (c.len(), None)),
                Err(e) => Err(e),
            },
            SiteRuntime::JsSpider => jsruntime::probe(&core, &ctx).await,
            SiteRuntime::Unsupported(r) => Err(runtime_unsupported_err(&r)),
        };
        let latency_ms = started.elapsed().as_millis() as i64;
        match outcome {
            Ok((count, detail)) => {
                {
                    let conn = core.db.lock().unwrap();
                    let _ = conn.execute("UPDATE site SET available = 1, unavailable_reason = NULL WHERE id = ?1", params![id]);
                }
                let mut v = json!({ "available": true, "latency_ms": latency_ms, "runtime": runtime_kind, "categories": count });
                if let Some(d) = detail {
                    v["detail"] = json!(d);
                }
                Ok(v)
            }
            Err(e) => {
                // Runtime-dependent failures (emulator off, network blocked, site down) must not
                // permanently flip the site to unavailable in the database; the config itself is valid.
                let permanent = runtime_kind == "unsupported" || runtime_kind == "maccms";
                if permanent {
                    let conn = core.db.lock().unwrap();
                    let _ = conn.execute("UPDATE site SET available = 0, unavailable_reason = ?1 WHERE id = ?2", params![truncate(&e.message, 200), id]);
                }
                Ok(json!({ "available": false, "reason": e.message, "latency_ms": latency_ms, "runtime": runtime_kind }))
            }
        }
    }
    .await;
    Ok(normalize_result(result))
}

// ---------------------------------------------------------------------------
// Unified site data access (Maccms JSON / Android Spider / JS Spider)
// ---------------------------------------------------------------------------

fn runtime_unsupported_err(reason: &str) -> IpcError {
    IpcError::new(codes::SITE_UNAVAILABLE, reason.to_string())
}

async fn spider_categories(core: &Arc<AppCore>, ctx: &SiteCtx) -> AppResult<Vec<Category>> {
    let raw = spider::invoke(core, ctx, "homeContent", json!([true]), Duration::from_secs(40)).await?;
    let (cats, _filters) = spider::parse_home(&raw)?;
    Ok(cats)
}

/// Fetch a detail for an arbitrary site context (used by the direct path and by
/// the "推荐片单/标题换源" fallback for `msearch:` cards).
pub(crate) async fn fetch_detail_for_ctx(core: &Arc<AppCore>, ctx: &SiteCtx, key: &str, title: &str) -> AppResult<Detail> {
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
    match spider::runtime_of(ctx) {
        SiteRuntime::Maccms => {
            let data = net::site_api_get(core, ctx, &[("ac", "detail"), ("ids", key)], Duration::from_secs(8)).await?;
            adapters::parse_maccms_detail(&data, ctx, &fallback)
        }
        SiteRuntime::JavaSpider => {
            let raw = spider::invoke(core, ctx, "detailContent", json!([[key]]), Duration::from_secs(35)).await?;
            spider::parse_detail(&raw, ctx, &fallback)
        }
        SiteRuntime::JsSpider => jsruntime::detail(core, ctx, key, &fallback.title).await,
        SiteRuntime::Unsupported(r) => Err(runtime_unsupported_err(&r)),
    }
}

/// Title-based fallback: search other sites for `title` and return the first
/// detail that has playable lines. Mirrors TVBox's behaviour for douban-style
/// recommendation cards (`vod_id` starting with `msearch:` or empty detail).
async fn detail_fallback_by_title(core: &Arc<AppCore>, current_site: i64, title: &str, rid: &str) -> AppResult<Detail> {
    let title = title.trim();
    if title.chars().count() < 1 {
        return Err(IpcError::new(codes::PARSE_ERROR, "片单卡片缺少片名，无法到其他站点匹配"));
    }
    let rid2 = format!("{}_fb", rid);
    let sr = search_inner(core, None, title.to_string(), 1, 8, rid2).await?;
    let mut candidates: Vec<(i64, String)> = Vec::new();
    for it in sr.items.iter() {
        if it.site_id == current_site || it.is_folder || it.key.trim().is_empty() {
            continue;
        }
        if !candidates.iter().any(|(sid, k)| *sid == it.site_id && k == &it.key) {
            candidates.push((it.site_id, it.key.clone()));
        }
        if candidates.len() >= 6 {
            break;
        }
    }
    // A candidate whose `detailContent` returns lines may still be unplayable (its
    // `playerContent` can hand back another site's local proxy URL, require a login, or
    // time out). Probe the first playable line of each candidate (short timeout) and use
    // the first one that really resolves; keep the first candidate with lines as the last
    // resort so the user still sees episode lists when every probe fails.
    let mut last_resort: Option<Detail> = None;
    let fallback_started = Instant::now();
    const FALLBACK_BUDGET: Duration = Duration::from_secs(25);
    for (site_id, key) in candidates {
        let remaining = FALLBACK_BUDGET.checked_sub(fallback_started.elapsed()).unwrap_or_default();
        if remaining.is_zero() {
            break;
        }
        let target_ctx = {
            let conn = core.db.lock().unwrap();
            match db::site_ctx(&conn, site_id) {
                Some((site, _src, c)) if site.enabled => Some(c),
                _ => None,
            }
        };
        let Some(tctx) = target_ctx else { continue };
        let Ok(Ok(mut d)) = tokio::time::timeout(remaining, fetch_detail_for_ctx(core, &tctx, &key, title)).await else { continue };
        if d.lines.is_empty() {
            continue;
        }
        // Pin the returned detail to the site/key that actually produced these lines,
        // so the player resolves `play_resolve` against the fallback site rather than
        // the card-only site (e.g. DouDou `msearch:` cards -> AiDj / other sites).
        d.item.site_id = tctx.site_id;
        d.item.site_key = tctx.site_key.clone();
        d.item.site_name = tctx.site_name.clone();
        d.item.source_id = tctx.source_id;
        d.item.source_name = tctx.source_name.clone();
        d.item.key = key.clone();
        let playable = fallback_probe_playable(core, &tctx, &d).await;
        if playable {
            return Ok(d);
        }
        if last_resort.is_none() {
            last_resort = Some(d);
        }
    }
    if let Some(d) = last_resort {
        return Ok(d);
    }
    Err(IpcError::new(
        codes::PLAY_URL_UNKNOWN,
        format!("推荐片单未找到可播放的《{}》（其他站点无同名可播放资源）", truncate(title, 30)),
    ))
}

/// Quick playability probe for a fallback detail: resolves the first line's first episode
/// through the spider runtime with a short total budget. A returned HTTP(S) URL counts as
/// playable — including loopback URLs served by a JavaSpider plugin's own embedded proxy
/// (e.g. 玩偶哥哥's 夸父/嘟嘟 Nano proxy on 127.0.0.1:6678); only unresolved TVBox
/// placeholders (port -1) are rejected.
fn probe_url_playable(u: &str) -> bool {
    let t = u.trim();
    let l = t.to_ascii_lowercase();
    if !(l.starts_with("http://") || l.starts_with("https://")) {
        return false;
    }
    if l.starts_with("http://127.0.0.1:-1/") || l.starts_with("http://localhost:-1/") || l.starts_with("http://0.0.0.0:-1/") {
        return false;
    }
    true
}

async fn fallback_probe_playable(core: &Arc<AppCore>, ctx: &SiteCtx, detail: &Detail) -> bool {
    let started = Instant::now();
    let budget = Duration::from_secs(12);
    for line in detail.lines.iter().take(3) {
        let Some(ep) = line.episodes.first() else { continue };
        let id = ep.url.trim();
        if id.is_empty() {
            continue;
        }
        let remaining = budget.checked_sub(started.elapsed()).unwrap_or_default();
        if remaining.is_zero() {
            break;
        }
        let fut = async {
            match spider::runtime_of(ctx) {
                SiteRuntime::Maccms => {
                    let u = if id.starts_with("http://") || id.starts_with("https://") {
                        id.to_string()
                    } else {
                        resolve_url(&ctx.api_url, id)
                    };
                    Ok(u)
                }
                SiteRuntime::JavaSpider => spider::resolve_player(core, ctx, &line.name, id).await.map(|o| o.url),
                SiteRuntime::JsSpider => jsruntime::player(core, ctx, &line.name, id).await.map(|o| o.url),
                SiteRuntime::Unsupported(_) => Err(IpcError::new(codes::SITE_UNAVAILABLE, "unsupported")),
            }
        };
        if let Ok(Ok(u)) = tokio::time::timeout(remaining, fut).await {
            if probe_url_playable(&u) {
                return true;
            }
        }
    }
    false
}

fn msearch_title(key: &str) -> String {
    let rest = key.trim_start_matches("msearch:");
    let parts: Vec<&str> = rest.split("###").collect();
    if parts.len() >= 2 {
        let t = parts[1].trim();
        if !t.is_empty() {
            return t.to_string();
        }
    }
    rest.trim_matches('#').trim().to_string()
}

// ---------------------------------------------------------------------------
// Catalog (Maccms JSON / Spider runtimes)
// ---------------------------------------------------------------------------

#[tauri::command]
pub async fn catalog_categories(
    core: CoreState<'_>,
    site_id: i64,
    request_id: Option<String>,
    fresh: Option<bool>,
) -> Result<Resp<Vec<Category>>, IpcError> {
    let core = core.inner().clone();
    let result: AppResult<Vec<Category>> = async {
        ensure_compliance(&core)?;
        let rid = request_id.unwrap_or_default();
        if is_cancelled(&core, &rid) {
            return Err(IpcError::new(codes::CANCELLED, "已取消"));
        }
        if !fresh.unwrap_or(false) {
            let caches = core.caches.lock().unwrap();
            if let Some((t, cats)) = caches.categories.get(&site_id) {
                if t.elapsed() < Duration::from_secs(600) {
                    return Ok(cats.clone());
                }
            }
        }
        let ctx = load_ctx(&core, site_id)?;
        let cats = match spider::runtime_of(&ctx) {
            SiteRuntime::Maccms => {
                let data = net::site_api_get(&core, &ctx, &[("ac", "list")], Duration::from_secs(8)).await?;
                adapters::parse_maccms_categories(&data)?
            }
            SiteRuntime::JavaSpider => spider_categories(&core, &ctx).await?,
            SiteRuntime::JsSpider => jsruntime::categories(&core, &ctx).await?,
            SiteRuntime::Unsupported(r) => return Err(runtime_unsupported_err(&r)),
        };
        if is_cancelled(&core, &rid) {
            return Err(IpcError::new(codes::CANCELLED, "已取消"));
        }
        {
            let mut caches = core.caches.lock().unwrap();
            caches.categories.insert(site_id, (Instant::now(), cats.clone()));
        }
        core.track("catalog_view", "", &short_hash(&ctx.site_key), json!({ "kind": "categories", "count": cats.len() }));
        Ok(cats)
    }
    .await;
    Ok(normalize_result(result))
}

#[tauri::command]
pub async fn catalog_list(
    core: CoreState<'_>,
    site_id: i64,
    category_id: Option<String>,
    page: Option<u32>,
    page_size: Option<u32>,
    request_id: Option<String>,
    fresh: Option<bool>,
) -> Result<Resp<Page<MediaItem>>, IpcError> {
    let core = core.inner().clone();
    let result: AppResult<Page<MediaItem>> = async {
        ensure_compliance(&core)?;
        let rid = request_id.unwrap_or_default();
        if is_cancelled(&core, &rid) {
            return Err(IpcError::new(codes::CANCELLED, "已取消"));
        }
        let page = page.unwrap_or(1).max(1);
        let page_size = page_size.unwrap_or(20).clamp(1, 60);
        let ctx = load_ctx(&core, site_id)?;
        let cid_owned = category_id.as_deref().map(|s| s.trim().to_string()).filter(|s| !s.is_empty() && s != "0" && s != "all");
        let cache_key = (site_id, cid_owned.clone().unwrap_or_default(), page);
        let force = fresh.unwrap_or(false);
        if !force {
            let caches = core.caches.lock().unwrap();
            if let Some((t, cp)) = caches.catalog_pages.get(&cache_key) {
                if t.elapsed() < Duration::from_secs(300) {
                    let mut items = cp.items.clone();
                    if items.len() > page_size as usize {
                        items.truncate(page_size as usize);
                    }
                    return Ok(Page { items, page, page_size, total: cp.total, page_count: cp.page_count, has_more: cp.has_more });
                }
            }
        }
        let page_s = page.to_string();
        // Maccms honours the page size parameter. Always pull a full 60-item page
        // so a small shelf request (e.g. home page 14) warms the cache for the
        // collection grid without a second network round-trip.
        let fetch_size = page_size.max(60);
        let size_s = fetch_size.to_string();
        let (mut items, page_count, total, has_more): (Vec<MediaItem>, u32, u64, bool) = match spider::runtime_of(&ctx) {
            SiteRuntime::Maccms => {
                let mut qp: Vec<(&str, &str)> = vec![("ac", "list"), ("pg", page_s.as_str()), ("h", size_s.as_str())];
                if let Some(cid) = cid_owned.as_deref() {
                    qp.push(("t", cid));
                }
                let data = net::site_api_get(&core, &ctx, &qp, Duration::from_secs(8)).await?;
                let (items, meta) = adapters::parse_maccms_list(&data, &ctx)?;
                let page_count = if meta.page_count > 0 {
                    meta.page_count
                } else if meta.total > 0 {
                    ((meta.total + fetch_size as u64 - 1) / fetch_size as u64).min(u32::MAX as u64) as u32
                } else if items.len() as u32 >= fetch_size {
                    page + 1
                } else {
                    page
                };
                let has_more = if meta.page_count > 0 { page < meta.page_count } else { items.len() as u32 >= fetch_size };
                (items, page_count, meta.total.max(0) as u64, has_more)
            }
            SiteRuntime::JavaSpider => {
                // Without an explicit category, fall back to the first category from homeContent.
                let tid = match cid_owned.clone() {
                    Some(c) => c,
                    None => spider_categories(&core, &ctx).await?.into_iter().find(|c| !c.id.is_empty()).map(|c| c.id).unwrap_or_default(),
                };
                let raw = spider::invoke(
                    &core,
                    &ctx,
                    "categoryContent",
                    json!([tid, page.to_string(), true, {}]),
                    Duration::from_secs(35),
                )
                .await?;
                let l = spider::parse_list(&raw, &ctx)?;
                let n = l.items.len() as u32;
                let pc = l.page_count.unwrap_or(if n >= page_size { page + 1 } else { page });
                let has_more = l.page_count.map(|p| page < p).unwrap_or(n >= page_size);
                (l.items, pc, l.total, has_more)
            }
            SiteRuntime::JsSpider => jsruntime::list(&core, &ctx, cid_owned.as_deref().unwrap_or(""), page, page_size).await?,
            SiteRuntime::Unsupported(r) => return Err(runtime_unsupported_err(&r)),
        };
        if is_cancelled(&core, &rid) {
            return Err(IpcError::new(codes::CANCELLED, "已取消"));
        }
        {
            let mut caches = core.caches.lock().unwrap();
            let now = Instant::now();
            caches.catalog_pages.retain(|_, (t, _)| now.duration_since(*t) < Duration::from_secs(600));
            caches.catalog_pages.insert(
                cache_key,
                (
                    now,
                    crate::core::CachedCatalogPage { items: items.clone(), total, page_count, has_more },
                ),
            );
            if caches.catalog_pages.len() > 384 {
                let mut keys: Vec<((i64, String, u32), Instant)> =
                    caches.catalog_pages.iter().map(|(k, (t, _))| (k.clone(), *t)).collect();
                keys.sort_by_key(|(_, t)| *t);
                for (k, _) in keys.into_iter().take(96) {
                    caches.catalog_pages.remove(&k);
                }
            }
        }
        if items.len() > page_size as usize {
            items.truncate(page_size as usize);
        }
        core.track(
            "catalog_view",
            "",
            &short_hash(&ctx.site_key),
            json!({ "kind": "list", "page": page, "count": items.len(), "category": category_id.unwrap_or_default().chars().take(16).collect::<String>() }),
        );
        Ok(Page { items, page, page_size, total, page_count, has_more })
    }
    .await;
    Ok(normalize_result(result))
}

const DETAIL_MEM_TTL: Duration = Duration::from_secs(1800);
const DETAIL_DISK_TTL_SECS: i64 = 12 * 3600;

fn detail_cache_path(core: &AppCore, site_id: i64, key: &str) -> std::path::PathBuf {
    core.dir
        .join("detail-cache")
        .join(format!("{}.json", spider::md5_hex(format!("{}:{}", site_id, key).as_bytes())))
}

fn read_disk_detail(core: &AppCore, site_id: i64, key: &str) -> Option<Detail> {
    let text = std::fs::read_to_string(detail_cache_path(core, site_id, key)).ok()?;
    let v: Value = serde_json::from_str(&text).ok()?;
    let saved_at = v.get("t").and_then(|x| x.as_i64())?;
    let now = now_ts();
    if now < saved_at || now - saved_at > DETAIL_DISK_TTL_SECS {
        return None;
    }
    serde_json::from_value::<Detail>(v.get("detail")?.clone()).ok()
}

fn write_disk_detail(core: &AppCore, site_id: i64, key: &str, detail: &Detail) {
    let path = detail_cache_path(core, site_id, key);
    let Ok(dir) = path.parent().map(|p| p.to_path_buf()).ok_or(()) else { return };
    let _ = std::fs::create_dir_all(&dir);
    let Ok(body) = serde_json::to_vec(&json!({ "t": now_ts(), "detail": detail })) else { return };
    let tmp = path.with_extension("json.tmp");
    if std::fs::write(&tmp, &body).is_ok() {
        let _ = std::fs::rename(&tmp, &path);
    }
}

#[tauri::command]
pub async fn vod_detail(core: CoreState<'_>, site_id: i64, item_key: String, request_id: Option<String>) -> Result<Resp<Detail>, IpcError> {
    let core = core.inner().clone();
    let result: AppResult<Detail> = async {
        ensure_compliance(&core)?;
        let rid = request_id.unwrap_or_default();
        if is_cancelled(&core, &rid) {
            return Err(IpcError::new(codes::CANCELLED, "已取消"));
        }
        let key = item_key.trim().to_string();
        if key.is_empty() {
            return Err(IpcError::new(codes::INVALID_PARAM, "缺少影片标识"));
        }
        let detail_key = (site_id, key.clone());
        let allow_disk = !key.starts_with("msearch:");

        // Fast path: warm in-memory detail (from a previous view or card prefetch).
        {
            let caches = core.caches.lock().unwrap();
            if let Some((t, d)) = caches.details.get(&detail_key) {
                if t.elapsed() < DETAIL_MEM_TTL {
                    return Ok(d.clone());
                }
            }
        }
        // Warm disk cache from an earlier app session (avoids a slow spider detailContent re-fetch).
        if allow_disk {
            if let Some(d) = read_disk_detail(&core, site_id, &key) {
                let mut caches = core.caches.lock().unwrap();
                caches.details.insert(detail_key.clone(), (Instant::now(), d.clone()));
                return Ok(d);
            }
        }

        // Single-flight per (site, key): a card-focus prefetch and the click's request
        // coalesce into one plugin invocation rather than running back-to-back inside
        // GuardHost's per-spider lock.
        let flight_lock = {
            let mut caches = core.caches.lock().unwrap();
            if let Some((t, d)) = caches.details.get(&detail_key) {
                if t.elapsed() < DETAIL_MEM_TTL {
                    return Ok(d.clone());
                }
            }
            caches
                .detail_locks
                .entry(detail_key.clone())
                .or_insert_with(|| Arc::new(tokio::sync::Mutex::new(())))
                .clone()
        };

        let outcome: AppResult<Detail> = {
            let _flight = flight_lock.lock().await;
            // Another request (e.g. the prefetch we raced with) may have just filled the cache.
            let cached = {
                let caches = core.caches.lock().unwrap();
                caches
                    .details
                    .get(&detail_key)
                    .filter(|(t, _)| t.elapsed() < DETAIL_MEM_TTL)
                    .map(|(_, d)| d.clone())
            };
            if let Some(d) = cached {
                Ok(d)
            } else if allow_disk {
                if let Some(d) = read_disk_detail(&core, site_id, &key) {
                    let mut caches = core.caches.lock().unwrap();
                    caches.details.insert(detail_key.clone(), (Instant::now(), d.clone()));
                    Ok(d)
                } else {
                    compute_vod_detail(&core, site_id, &key, &rid, allow_disk).await
                }
            } else {
                compute_vod_detail(&core, site_id, &key, &rid, false).await
            }
        };

        {
            let mut caches = core.caches.lock().unwrap();
            // The map holds one Arc and this function holds one; more means waiters are
            // still queued on the lock, so keep the entry for them to reuse.
            if Arc::strong_count(&flight_lock) == 2 {
                caches.detail_locks.remove(&detail_key);
            }
        }
        outcome
    }
    .await;
    Ok(normalize_result(result))
}

async fn compute_vod_detail(core: &Arc<AppCore>, site_id: i64, key: &str, rid: &str, persist_disk: bool) -> AppResult<Detail> {
    let ctx = load_ctx(core, site_id)?;
    let runtime = spider::runtime_of(&ctx);
    let detail = if key.starts_with("msearch:") && runtime != SiteRuntime::Maccms {
        // Douban-style recommendation card: title-only, resolve through other sites' search.
        let title = msearch_title(key);
        detail_fallback_by_title(core, ctx.site_id, &title, rid).await?
    } else {
        let detail = fetch_detail_for_ctx(core, &ctx, key, "").await?;
        if detail.lines.is_empty() && runtime != SiteRuntime::Maccms && !detail.item.title.is_empty() && detail.item.title != "未命名" {
            let title = detail.item.title.clone();
            match detail_fallback_by_title(core, ctx.site_id, &title, rid).await {
                Ok(d) => d,
                Err(_) => detail,
            }
        } else {
            detail
        }
    };
    if is_cancelled(core, rid) {
        return Err(IpcError::new(codes::CANCELLED, "已取消"));
    }
    {
        let mut caches = core.caches.lock().unwrap();
        caches.details.insert((site_id, key.to_string()), (Instant::now(), detail.clone()));
        if caches.details.len() > 400 {
            // Drop oldest half to bound memory.
            let mut keys: Vec<((i64, String), Instant)> = caches.details.iter().map(|(k, (t, _))| (k.clone(), *t)).collect();
            keys.sort_by_key(|(_, t)| *t);
            for (k, _) in keys.into_iter().take(200) {
                caches.details.remove(&k);
            }
        }
    }
    if persist_disk {
        write_disk_detail(core, site_id, key, &detail);
    }
    core.track("vod_detail_view", "", &short_hash(&ctx.site_key), json!({ "line_count": detail.lines.len() }));
    Ok(detail)
}

async fn search_inner(
    core: &Arc<AppCore>,
    site_key: Option<String>,
    keyword: String,
    page: u32,
    page_size: u32,
    request_id: String,
) -> AppResult<SearchResult> {
    ensure_compliance(core)?;
    let keyword = keyword.trim().to_string();
    if keyword.is_empty() {
        return Err(IpcError::new(codes::INVALID_PARAM, "请输入搜索关键词"));
    }
    if keyword.chars().count() > 100 {
        return Err(IpcError::new(codes::INVALID_PARAM, "搜索关键词过长"));
    }
    let rid = if request_id.trim().is_empty() { format!("search_{}", now_ms()) } else { request_id.trim().to_string() };
    let targets: Vec<SiteCtx> = {
        let conn = core.db.lock().unwrap();
        let sources = db::list_sources(&conn);
        let enabled_sources: HashSet<i64> = sources.iter().filter(|s| s.enabled).map(|s| s.id).collect();
        let sites = db::list_sites(&conn, None);
        let filter_key = site_key.as_deref().map(|s| s.trim()).filter(|s| !s.is_empty());
        let mut out = Vec::new();
        for site in sites {
            if !site.enabled || !site.available || !site.searchable || !enabled_sources.contains(&site.config_source_id) {
                continue;
            }
            if let Some(k) = filter_key {
                if site.key != k && site.id.to_string() != k {
                    continue;
                }
            }
            if let Some((_site, _source, ctx)) = db::site_ctx(&conn, site.id) {
                out.push(ctx);
            }
        }
        out
    };
    if targets.is_empty() {
        return Err(if site_key.is_some() {
            IpcError::new(codes::SITE_UNAVAILABLE, "该站点当前不可搜索（可能已停用、不可用或未开启搜索）")
        } else {
            IpcError::new(codes::SITE_UNAVAILABLE, "没有可搜索的站点，请先导入配置并启用可用站点")
        });
    }
    {
        let mut caches = core.caches.lock().unwrap();
        if caches.cancelled.len() > 128 {
            caches.cancelled.clear();
        }
        caches.cancelled.remove(&rid);
    }
    let total = targets.len();
    let page_s = page.to_string();
    let size_s = page_size.to_string();
    core.track("search_submit", "", "", json!({ "site_count": total, "page": page, "single_site": site_key.is_some() }));
    let mut set: JoinSet<(usize, Result<Vec<MediaItem>, (String, String)>, i64)> = JoinSet::new();
    for (idx, ctx) in targets.iter().cloned().enumerate() {
        let core2 = core.clone();
        let kw = keyword.clone();
        let rid2 = rid.clone();
        let page_s2 = page_s.clone();
        let size_s2 = size_s.clone();
        set.spawn(async move {
            let started = Instant::now();
            let cache_key = (ctx.site_id, kw.trim().to_lowercase(), page);
            // Short-lived per-site result cache: repeating a search (or paging
            // back) answers instantly without another upstream round-trip.
            if let Some(items) = {
                let caches = core2.caches.lock().unwrap();
                caches.search_results.get(&cache_key).and_then(|(t, list)| {
                    if t.elapsed() < Duration::from_secs(180) {
                        Some(list.clone())
                    } else {
                        None
                    }
                })
            } {
                return (idx, Ok(items), 0);
            }
            let _permit = core2.search_sem.acquire().await;
            if core2.caches.lock().unwrap().is_cancelled(&rid2) {
                return (idx, Err(("cancelled".to_string(), String::new())), started.elapsed().as_millis() as i64);
            }
            let res: AppResult<Vec<MediaItem>> = match spider::runtime_of(&ctx) {
                SiteRuntime::Maccms => {
                    let r = net::site_api_get(
                        &core2,
                        &ctx,
                        &[("ac", "detail"), ("wd", kw.as_str()), ("pg", page_s2.as_str()), ("h", size_s2.as_str())],
                        Duration::from_secs(7),
                    )
                    .await;
                    match r {
                        Ok(data) => adapters::parse_maccms_list(&data, &ctx).map(|(items, _meta)| items),
                        Err(e) => Err(e),
                    }
                }
                SiteRuntime::JavaSpider => {
                    let r = spider::invoke(
                        &core2,
                        &ctx,
                        "searchContent",
                        json!([kw, false, page_s2]),
                        Duration::from_secs(14),
                    )
                    .await;
                    match r {
                        Ok(raw) => spider::parse_list(&raw, &ctx).map(|l| l.items),
                        // Empty string from searchContent means "no hits", not a failure.
                        Err(e) if spider::is_empty_result_err(&e) => Ok(Vec::new()),
                        Err(e) => Err(e),
                    }
                }
                SiteRuntime::JsSpider => jsruntime::search(&core2, &ctx, &kw, page).await,
                SiteRuntime::Unsupported(r) => Err(runtime_unsupported_err(&r)),
            };
            let out = match res {
                Ok(items) => {
                    let mut caches = core2.caches.lock().unwrap();
                    let now = Instant::now();
                    if caches.search_results.len() > 512 {
                        caches.search_results.retain(|_, (t, _)| now.duration_since(*t) < Duration::from_secs(180));
                    }
                    caches.search_results.insert(cache_key, (now, items.clone()));
                    Ok(items)
                }
                Err(e) => {
                    let st = if e.code == codes::TIMEOUT { "timeout" } else if e.code == codes::CANCELLED { "cancelled" } else { "error" };
                    Err((st.to_string(), e.message))
                }
            };
            (idx, out, started.elapsed().as_millis() as i64)
        });
    }
    let mut results: Vec<(usize, Result<Vec<MediaItem>, (String, String)>, i64)> = Vec::new();
    let mut cancelled = false;
    while let Some(joined) = set.join_next().await {
        let Ok(r) = joined else { continue };
        let idx = r.0;
        if let Some(ctx) = targets.get(idx) {
            let (status, count, message) = match &r.1 {
                Ok(items) => ("success".to_string(), items.len(), None),
                Err((st, m)) => (st.clone(), 0, if m.is_empty() { None } else { Some(m.clone()) }),
            };
            let chunk_items = match &r.1 {
                Ok(items) => Some(items.clone()),
                Err(_) => None,
            };
            core.emit(
                "catalog:search-chunk",
                json!({
                    "request_id": rid,
                    "site_key": ctx.site_key,
                    "site_name": ctx.site_name,
                    "status": status,
                    "count": count,
                    "done": results.len() + 1,
                    "total": total,
                    // Streamed so the grid fills in as each site responds
                    // instead of waiting for the slowest one.
                    "items": chunk_items,
                }),
            );
        }
        results.push(r);
        if core.caches.lock().unwrap().is_cancelled(&rid) {
            cancelled = true;
            set.abort_all();
            break;
        }
    }
    drop(set);

    results.sort_by_key(|r| r.0);
    let mut items: Vec<MediaItem> = Vec::new();
    let mut seen: HashMap<String, usize> = HashMap::new();
    let mut status_pairs: Vec<(usize, SiteSearchStatus)> = Vec::new();
    let mut total_raw = 0usize;
    for (idx, res, ms) in &results {
        let Some(ctx) = targets.get(*idx) else { continue };
        match res {
            Ok(list) => {
                let n = list.len();
                total_raw += n;
                for item in list {
                    let dk = format!("{}\u{1}{}", item.title.trim().to_lowercase(), item.year.trim());
                    if let Some(&pos) = seen.get(&dk) {
                        let ref_ = SiteRef {
                            source_id: ctx.source_id,
                            source_name: ctx.source_name.clone(),
                            site_id: ctx.site_id,
                            site_name: ctx.site_name.clone(),
                            item_key: item.key.clone(),
                        };
                        let existing = &mut items[pos];
                        if existing.site_id != ref_.site_id
                            && !existing.alt_sources.iter().any(|s| s.site_id == ref_.site_id && s.item_key == ref_.item_key)
                            && existing.alt_sources.len() < 8
                        {
                            existing.alt_sources.push(ref_);
                        }
                    } else {
                        seen.insert(dk, items.len());
                        items.push(item.clone());
                    }
                }
                status_pairs.push((
                    *idx,
                    SiteSearchStatus {
                        site_id: ctx.site_id,
                        site_key: ctx.site_key.clone(),
                        site_name: ctx.site_name.clone(),
                        source_id: ctx.source_id,
                        source_name: ctx.source_name.clone(),
                        status: "success".into(),
                        count: n,
                        duration_ms: *ms,
                        message: None,
                    },
                ));
            }
            Err((st, msg)) => {
                let status = if cancelled && st != "cancelled" { "cancelled" } else { st.as_str() };
                status_pairs.push((
                    *idx,
                    SiteSearchStatus {
                        site_id: ctx.site_id,
                        site_key: ctx.site_key.clone(),
                        site_name: ctx.site_name.clone(),
                        source_id: ctx.source_id,
                        source_name: ctx.source_name.clone(),
                        status: status.to_string(),
                        count: 0,
                        duration_ms: *ms,
                        message: if msg.is_empty() { None } else { Some(msg.clone()) },
                    },
                ));
            }
        }
    }
    let done: HashSet<usize> = results.iter().map(|r| r.0).collect();
    for (idx, ctx) in targets.iter().enumerate() {
        if !done.contains(&idx) {
            status_pairs.push((
                idx,
                SiteSearchStatus {
                    site_id: ctx.site_id,
                    site_key: ctx.site_key.clone(),
                    site_name: ctx.site_name.clone(),
                    source_id: ctx.source_id,
                    source_name: ctx.source_name.clone(),
                    status: "cancelled".into(),
                    count: 0,
                    duration_ms: 0,
                    message: None,
                },
            ));
        }
    }
    status_pairs.sort_by_key(|(i, _)| *i);
    let site_status: Vec<SiteSearchStatus> = status_pairs.into_iter().map(|(_, s)| s).collect();
    let success_site_count = site_status.iter().filter(|s| s.status == "success").count();
    let failed_site_count = site_status.iter().filter(|s| s.status == "timeout" || s.status == "error").count();
    let total_deduped = items.len();
    core.caches.lock().unwrap().clear_cancelled(&rid);
    core.track(
        "search_results",
        "",
        "",
        json!({ "site_count": total, "success_site_count": success_site_count, "failed_site_count": failed_site_count, "total_raw": total_raw, "total_deduped": total_deduped, "cancelled": cancelled }),
    );
    Ok(SearchResult { items, site_status, total_raw, total_deduped, success_site_count, failed_site_count, cancelled })
}

#[tauri::command]
pub async fn catalog_search(
    core: CoreState<'_>,
    site_key: Option<String>,
    keyword: String,
    page: Option<u32>,
    page_size: Option<u32>,
    request_id: Option<String>,
) -> Result<Resp<SearchResult>, IpcError> {
    let core = core.inner().clone();
    let p = page.unwrap_or(1).max(1);
    let ps = page_size.unwrap_or(20).clamp(1, 60);
    Ok(normalize_result(search_inner(&core, site_key, keyword, p, ps, request_id.unwrap_or_default()).await))
}

#[tauri::command]
pub fn catalog_search_cancel(core: CoreState<'_>, request_id: String) -> Resp<Value> {
    let core = core.inner();
    if !request_id.trim().is_empty() {
        let mut caches = core.caches.lock().unwrap();
        if caches.cancelled.len() > 128 {
            caches.cancelled.clear();
        }
        caches.cancelled.insert(request_id.trim().to_string());
    }
    Resp::ok(json!({ "cancelled": true }))
}

// ---------------------------------------------------------------------------
// Live
// ---------------------------------------------------------------------------

#[tauri::command]
pub async fn live_source_import(
    core: CoreState<'_>,
    source_type: String,
    location: String,
    content: Option<String>,
    name: Option<String>,
) -> Result<Resp<LiveImportResult>, IpcError> {
    let core = core.inner().clone();
    let result: AppResult<LiveImportResult> = async {
        ensure_compliance(&core)?;
        let st = source_type.trim().to_ascii_lowercase();
        let loc = location.trim().to_string();
        let inline = content.filter(|c| !c.trim().is_empty());
        let text = if let Some(c) = inline {
            c
        } else if st == "local" {
            if loc.is_empty() {
                return Err(IpcError::new(codes::INVALID_PARAM, "请提供直播源文件路径"));
            }
            let path = Path::new(&loc);
            if !path.is_file() {
                return Err(IpcError::new(codes::BAD_REQUEST, format!("直播源文件不存在：{}", loc)));
            }
            let meta = std::fs::metadata(path).map_err(|e| IpcError::new(codes::BAD_REQUEST, format!("无法读取文件：{}", e)))?;
            if meta.len() > 16 * 1024 * 1024 {
                return Err(IpcError::new(codes::BAD_REQUEST, "直播源文件超过 16MB 限制"));
            }
            std::fs::read_to_string(path).map_err(|e| IpcError::new(codes::BAD_REQUEST, format!("无法读取文件（需为 UTF-8 文本）：{}", e)))?
        } else if st == "url" {
            if loc.is_empty() {
                return Err(IpcError::new(codes::INVALID_PARAM, "请提供直播源订阅 URL"));
            }
            let ua = net::default_ua(&core).await;
            let fetched = net::fetch_bytes(
                &core,
                &loc,
                Zone::ConfigMetadata,
                &[],
                &ua,
                Duration::from_secs(10),
                16 * 1024 * 1024,
                false,
                None,
            )
            .await?;
            fetched.text()
        } else {
            return Err(IpcError::new(codes::INVALID_PARAM, "source_type 只能是 local 或 url"));
        };
        let (channels, skipped) = adapters::parse_live_playlist(&text)?;
        let mut conn_guard = core.db.lock().unwrap();
        let conn = &mut *conn_guard;
        // Derive a readable name.
        let base_name = match name.as_deref().map(|s| s.trim()).filter(|s| !s.is_empty()) {
            Some(n) => n.chars().take(80).collect::<String>(),
            None => {
                if st == "local" && !loc.is_empty() {
                    Path::new(&loc).file_stem().and_then(|s| s.to_str()).map(|s| s.to_string()).unwrap_or_else(|| "直播源".into())
                } else if let Ok(u) = url::Url::parse(&loc) {
                    u.host_str().map(|h| format!("{} 直播", h)).unwrap_or_else(|| "直播源".into())
                } else {
                    "直播源".into()
                }
            }
        };
        let existing_same: Option<i64> = if !loc.is_empty() {
            conn.query_row(
                "SELECT id FROM live_source WHERE name = ?1 AND location = ?2",
                params![base_name, loc],
                |r| r.get(0),
            )
            .optional()
            .ok()
            .flatten()
        } else {
            None
        };
        let final_name = if existing_same.is_some() {
            base_name
        } else {
            let mut candidate = base_name.clone();
            let mut n = 2;
            loop {
                let dup: Option<i64> = conn
                    .query_row("SELECT id FROM live_source WHERE name = ?1", params![candidate], |r| r.get(0))
                    .optional()
                    .ok()
                    .flatten();
                if dup.is_none() {
                    break candidate;
                }
                candidate = format!("{} ({})", base_name, n);
                n += 1;
                if n > 999 {
                    break candidate;
                }
            }
        };
        let tx = conn.transaction().map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let live_source_id = match existing_same {
            Some(id) => {
                tx.execute("DELETE FROM live_channel WHERE live_source_id = ?1", params![id])
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                tx.execute("DELETE FROM live_group WHERE live_source_id = ?1", params![id])
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                tx.execute("UPDATE live_source SET enabled = 1 WHERE id = ?1", params![id])
                    .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                id
            }
            None => {
                tx.execute(
                    "INSERT INTO live_source (name, source_type, location, enabled, config_source_id, created_at) VALUES (?1, ?2, ?3, 1, 0, ?4)",
                    params![final_name, st, loc, now_ts()],
                )
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                tx.last_insert_rowid()
            }
        };
        let mut group_ids: HashMap<String, i64> = HashMap::new();
        let mut group_order: Vec<String> = Vec::new();
        for ch in &channels {
            if !group_ids.contains_key(&ch.group) {
                group_order.push(ch.group.clone());
                let sort = group_order.len() as i64 - 1;
                tx.execute(
                    "INSERT INTO live_group (live_source_id, name, sort_order) VALUES (?1, ?2, ?3)",
                    params![live_source_id, ch.group, sort],
                )
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
                group_ids.insert(ch.group.clone(), tx.last_insert_rowid());
            }
        }
        for (i, ch) in channels.iter().enumerate() {
            let gid = group_ids.get(&ch.group).copied().unwrap_or(0);
            tx.execute(
                "INSERT INTO live_channel (live_source_id, group_id, name, stream_url, tvg_id, logo, sort_order) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![live_source_id, gid, ch.name, ch.url, ch.tvg_id, ch.logo, i as i64],
            )
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        }
        tx.commit().map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        // Drop the DB guard before core.track() locks core.db again (non-reentrant).
        drop(conn_guard);
        core.track(
            "live_source_import",
            &short_hash(&loc),
            "",
            json!({ "source_type": st, "group_count": group_order.len(), "channel_count": channels.len(), "skipped": skipped }),
        );
        Ok(LiveImportResult {
            live_source_id,
            name: final_name,
            group_count: group_order.len(),
            channel_count: channels.len(),
            skipped,
        })
    }
    .await;
    Ok(normalize_result(result))
}

fn row_to_live_source(r: &rusqlite::Row<'_>) -> rusqlite::Result<LiveSourceView> {
    Ok(LiveSourceView {
        id: r.get("id")?,
        name: r.get("name")?,
        source_type: r.get("source_type")?,
        location: r.get("location")?,
        enabled: r.get::<_, i64>("enabled")? != 0,
        group_count: r.get("group_count").unwrap_or(0),
        channel_count: r.get("channel_count").unwrap_or(0),
        created_at: r.get("created_at")?,
    })
}

const LIVE_SOURCE_SELECT: &str = "SELECT ls.id, ls.name, ls.source_type, ls.location, ls.enabled, ls.created_at, (SELECT COUNT(*) FROM live_group g WHERE g.live_source_id = ls.id) AS group_count, (SELECT COUNT(*) FROM live_channel c WHERE c.live_source_id = ls.id) AS channel_count FROM live_source ls";

#[tauri::command]
pub fn live_source_list(core: CoreState<'_>) -> Resp<Vec<LiveSourceView>> {
    let core = core.inner();
    let result: AppResult<Vec<LiveSourceView>> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let sql = format!("{} ORDER BY ls.id ASC", LIVE_SOURCE_SELECT);
        let mut out = Vec::new();
        let mut stmt = conn.prepare(&sql).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let rows = stmt.query_map([], row_to_live_source).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        out.extend(rows.flatten());
        Ok(out)
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn live_source_delete(core: CoreState<'_>, id: i64) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        let mut conn = core.db.lock().unwrap();
        let tx = conn.transaction().map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        tx.execute("DELETE FROM live_channel WHERE live_source_id = ?1", params![id])
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        tx.execute("DELETE FROM live_group WHERE live_source_id = ?1", params![id])
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        tx.execute("DELETE FROM live_source WHERE id = ?1", params![id])
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        tx.execute(
            "DELETE FROM favorite WHERE target_type = 'live' AND json_extract(extra_json, '$.live_source_id') = ?1",
            params![id],
        )
        .ok();
        tx.commit().map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        Ok(json!({}))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn live_source_update(core: CoreState<'_>, id: i64, enabled: Option<bool>, name: Option<String>) -> Resp<LiveSourceView> {
    let core = core.inner();
    let result: AppResult<LiveSourceView> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        if let Some(e) = enabled {
            conn.execute("UPDATE live_source SET enabled = ?1 WHERE id = ?2", params![e as i64, id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        }
        if let Some(n) = name.as_deref().map(|s| s.trim()).filter(|s| !s.is_empty()) {
            conn.execute("UPDATE live_source SET name = ?1 WHERE id = ?2", params![n, id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        }
        let sql = format!("{} WHERE ls.id = ?1", LIVE_SOURCE_SELECT);
        conn.query_row(&sql, params![id], row_to_live_source)
            .optional()
            .ok()
            .flatten()
            .ok_or_else(|| IpcError::new(codes::NOT_FOUND, "直播源不存在"))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn live_group_list(core: CoreState<'_>, live_source_id: i64) -> Resp<Vec<LiveGroup>> {
    let core = core.inner();
    let result: AppResult<Vec<LiveGroup>> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let mut stmt = conn
            .prepare(
                "SELECT g.id, g.live_source_id, g.name, (SELECT COUNT(*) FROM live_channel c WHERE c.group_id = g.id) AS channel_count FROM live_group g WHERE g.live_source_id = ?1 ORDER BY g.sort_order ASC, g.id ASC",
            )
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let rows = stmt
            .query_map(params![live_source_id], |r| {
                Ok(LiveGroup {
                    id: r.get("id")?,
                    live_source_id: r.get("live_source_id")?,
                    name: r.get("name")?,
                    channel_count: r.get("channel_count").unwrap_or(0),
                })
            })
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        Ok(rows.flatten().collect())
    })();
    normalize_result(result)
}

fn get_live_group(conn: &rusqlite::Connection, id: i64) -> Option<LiveGroup> {
    conn.query_row(
        "SELECT g.id, g.live_source_id, g.name, (SELECT COUNT(*) FROM live_channel c WHERE c.group_id = g.id) AS channel_count FROM live_group g WHERE g.id = ?1",
        params![id],
        |r| {
            Ok(LiveGroup {
                id: r.get("id")?,
                live_source_id: r.get("live_source_id")?,
                name: r.get("name")?,
                channel_count: r.get("channel_count").unwrap_or(0),
            })
        },
    )
    .optional()
    .ok()
    .flatten()
}

#[tauri::command]
pub fn live_group_update(core: CoreState<'_>, id: i64, name: Option<String>) -> Resp<LiveGroup> {
    let core = core.inner();
    let result: AppResult<LiveGroup> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        if get_live_group(&conn, id).is_none() {
            return Err(IpcError::new(codes::NOT_FOUND, "分组不存在"));
        }
        if let Some(n) = name.as_deref().map(|s| s.trim()).filter(|s| !s.is_empty()) {
            conn.execute("UPDATE live_group SET name = ?1 WHERE id = ?2", params![n.chars().take(60).collect::<String>(), id])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        }
        get_live_group(&conn, id).ok_or_else(|| IpcError::new(codes::DB_ERROR, "读取分组失败"))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn live_channel_list(
    core: CoreState<'_>,
    live_source_id: i64,
    group_id: Option<i64>,
    keyword: Option<String>,
    page: Option<u32>,
    page_size: Option<u32>,
) -> Resp<Page<LiveChannel>> {
    let core = core.inner();
    let result: AppResult<Page<LiveChannel>> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let page = page.unwrap_or(1).max(1);
        let page_size = page_size.unwrap_or(200).clamp(1, 500);
        let kw = keyword.unwrap_or_default().trim().to_string();
        let mut where_sql = String::from(" WHERE c.live_source_id = ?");
        let mut args: Vec<i64> = vec![live_source_id];
        if let Some(gid) = group_id {
            where_sql.push_str(" AND c.group_id = ?");
            args.push(gid);
        }
        let like_pattern: Option<String> = if kw.is_empty() {
            None
        } else {
            let escaped = kw.replace('\\', "\\\\").replace('%', "\\%").replace('_', "\\_");
            Some(format!("%{}%", escaped))
        };
        if like_pattern.is_some() {
            where_sql.push_str(" AND c.name LIKE ? ESCAPE '\\'");
        }
        // Count
        let count_sql = format!("SELECT COUNT(*) FROM live_channel c{}", where_sql);
        let total: i64 = if let Some(pat) = &like_pattern {
            let mut a = args.clone();
            let sql = format!("{} ", count_sql);
            // bind: ints then string
            let mut stmt = conn.prepare(&sql).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            let mut vals: Vec<rusqlite::types::Value> = a.drain(..).map(rusqlite::types::Value::Integer).collect();
            vals.push(rusqlite::types::Value::Text(pat.clone()));
            stmt.query_row(params_from_iter(vals), |r| r.get(0)).unwrap_or(0)
        } else {
            let mut stmt = conn.prepare(&count_sql).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            let vals: Vec<rusqlite::types::Value> = args.iter().map(|i| rusqlite::types::Value::Integer(*i)).collect();
            stmt.query_row(params_from_iter(vals), |r| r.get(0)).unwrap_or(0)
        };
        let offset = (page as i64 - 1) * page_size as i64;
        let list_sql = format!(
            "SELECT c.id, c.live_source_id, c.group_id, COALESCE(g.name, '') AS group_name, c.name, c.stream_url, c.tvg_id, c.logo FROM live_channel c LEFT JOIN live_group g ON g.id = c.group_id{} ORDER BY COALESCE(g.sort_order, 0) ASC, c.group_id ASC, c.sort_order ASC, c.id ASC LIMIT ? OFFSET ?",
            where_sql
        );
        let mut stmt = conn.prepare(&list_sql).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let mut vals: Vec<rusqlite::types::Value> = args.iter().map(|i| rusqlite::types::Value::Integer(*i)).collect();
        if let Some(pat) = &like_pattern {
            vals.push(rusqlite::types::Value::Text(pat.clone()));
        }
        vals.push(rusqlite::types::Value::Integer(page_size as i64));
        vals.push(rusqlite::types::Value::Integer(offset));
        let rows = stmt
            .query_map(params_from_iter(vals), |r| {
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
            })
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let items: Vec<LiveChannel> = rows.flatten().collect();
        let page_count = ((total + page_size as i64 - 1) / page_size as i64).max(0) as u32;
        Ok(Page {
            items,
            page,
            page_size,
            total: total.max(0) as u64,
            page_count,
            has_more: (page as i64) * (page_size as i64) < total,
        })
    })();
    normalize_result(result)
}

#[tauri::command]
pub async fn live_channel_switch(core: CoreState<'_>, channel_id: i64, mode: Option<String>, request_id: Option<String>) -> Result<Resp<LivePlayback>, IpcError> {
    let core = core.inner().clone();
    let result = async {
        ensure_compliance(&core)?;
        let m = mode.unwrap_or_else(|| "select".to_string());
        let rid = request_id.unwrap_or_default();
        media::live_channel_switch(&core, channel_id, &m, &rid).await
    }
    .await;
    Ok(normalize_result(result))
}

#[tauri::command]
pub fn live_diagnose(core: CoreState<'_>, channel_id: Option<i64>, error_code: u32, message: String) -> Resp<LiveDiagnose> {
    let core = core.inner();
    let _ = channel_id;
    ensure_compliance(core).map_err(|e| e.message).ok();
    let d = media::live_diagnose(error_code, &message);
    core.track("live_error", "", "", json!({ "error_code": error_code, "reason_type": d.reason_type }));
    Resp::ok(d)
}

// ---------------------------------------------------------------------------
// Favorites & history
// ---------------------------------------------------------------------------

fn row_to_favorite(r: &rusqlite::Row<'_>) -> rusqlite::Result<Favorite> {
    Ok(Favorite {
        id: r.get("id")?,
        target_type: r.get("target_type")?,
        source_id: r.get("source_id")?,
        site_id: r.get("site_id")?,
        site_key: r.get("site_key")?,
        item_key: r.get("item_key")?,
        title: r.get("title")?,
        cover_url: r.get("cover_url")?,
        subtitle: r.get("subtitle")?,
        extra_json: r.get("extra_json")?,
        created_at: r.get("created_at")?,
    })
}

const FAVORITE_SELECT: &str = "SELECT id, target_type, source_id, site_id, site_key, item_key, title, cover_url, subtitle, extra_json, created_at FROM favorite";

#[tauri::command]
pub fn live_channel_favorite_add(core: CoreState<'_>, channel_id: i64) -> Resp<Favorite> {
    let core = core.inner();
    let result: AppResult<Favorite> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let Some(ch) = media::get_live_channel(&conn, channel_id) else {
            return Err(IpcError::new(codes::NOT_FOUND, "频道不存在"));
        };
        let item_key = format!("live:{}", ch.id);
        let extra = json!({
            "channel_id": ch.id,
            "group": ch.group_name,
            "live_source_id": ch.live_source_id,
            "stream_url": ch.stream_url,
            "tvg_id": ch.tvg_id,
        })
        .to_string();
        conn.execute(
            "INSERT INTO favorite (target_type, source_id, site_id, site_key, item_key, title, cover_url, subtitle, extra_json, created_at) VALUES ('live', 0, 0, 'live', ?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(target_type, item_key, site_key) DO UPDATE SET title = excluded.title, cover_url = excluded.cover_url, subtitle = excluded.subtitle, extra_json = excluded.extra_json",
            params![item_key, ch.name, ch.logo, ch.group_name, extra, now_ts()],
        )
        .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let sql = format!("{} WHERE target_type = 'live' AND item_key = ?1 AND site_key = 'live'", FAVORITE_SELECT);
        conn.query_row(&sql, params![item_key], row_to_favorite)
            .optional()
            .ok()
            .flatten()
            .ok_or_else(|| IpcError::new(codes::DB_ERROR, "收藏写入失败"))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn live_channel_favorite_remove(core: CoreState<'_>, favorite_id: i64) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        conn.execute("DELETE FROM favorite WHERE id = ?1 AND target_type = 'live'", params![favorite_id])
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        Ok(json!({}))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn favorite_list(core: CoreState<'_>, target_type: Option<String>, page: Option<u32>, page_size: Option<u32>) -> Resp<Page<Favorite>> {
    let core = core.inner();
    let result: AppResult<Page<Favorite>> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let tt = target_type.unwrap_or_else(|| "all".to_string());
        let page = page.unwrap_or(1).max(1);
        let page_size = page_size.unwrap_or(60).clamp(1, 200);
        let offset = (page as i64 - 1) * page_size as i64;
        let (total, items): (i64, Vec<Favorite>) = if tt == "all" || tt.is_empty() {
            let total: i64 = conn.query_row("SELECT COUNT(*) FROM favorite", [], |r| r.get(0)).unwrap_or(0);
            let sql = format!("{} ORDER BY created_at DESC, id DESC LIMIT ?1 OFFSET ?2", FAVORITE_SELECT);
            let mut stmt = conn.prepare(&sql).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            let rows = stmt.query_map(params![page_size, offset], row_to_favorite).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            (total, rows.flatten().collect())
        } else {
            let total: i64 = conn.query_row("SELECT COUNT(*) FROM favorite WHERE target_type = ?1", params![tt], |r| r.get(0)).unwrap_or(0);
            let sql = format!("{} WHERE target_type = ?1 ORDER BY created_at DESC, id DESC LIMIT ?2 OFFSET ?3", FAVORITE_SELECT);
            let mut stmt = conn.prepare(&sql).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            let rows = stmt
                .query_map(params![tt, page_size, offset], row_to_favorite)
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            (total, rows.flatten().collect())
        };
        let page_count = ((total + page_size as i64 - 1) / page_size as i64).max(0) as u32;
        Ok(Page { items, page, page_size, total: total.max(0) as u64, page_count, has_more: (page as i64) * (page_size as i64) < total })
    })();
    normalize_result(result)
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
pub fn favorite_toggle(
    core: CoreState<'_>,
    target_type: String,
    item_key: String,
    title: String,
    cover_url: Option<String>,
    site_key: Option<String>,
    site_id: Option<i64>,
    source_id: Option<i64>,
    subtitle: Option<String>,
    extra_json: Option<String>,
) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let tt = target_type.trim().to_string();
        if tt != "vod" && tt != "live" {
            return Err(IpcError::new(codes::INVALID_PARAM, "target_type 只能是 vod 或 live"));
        }
        let key = item_key.trim().to_string();
        if key.is_empty() {
            return Err(IpcError::new(codes::INVALID_PARAM, "缺少收藏对象标识"));
        }
        let sk = site_key.unwrap_or_default();
        let existing_id: Option<i64> = conn
            .query_row(
                "SELECT id FROM favorite WHERE target_type = ?1 AND item_key = ?2 AND site_key = ?3",
                params![tt, key, sk],
                |r| r.get(0),
            )
            .optional()
            .ok()
            .flatten();
        if let Some(fid) = existing_id {
            conn.execute("DELETE FROM favorite WHERE id = ?1", params![fid])
                .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
            return Ok(json!({ "favorited": false }));
        }
        conn.execute(
            "INSERT INTO favorite (target_type, source_id, site_id, site_key, item_key, title, cover_url, subtitle, extra_json, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![
                tt,
                source_id.unwrap_or(0),
                site_id.unwrap_or(0),
                sk,
                key,
                title.trim(),
                cover_url.unwrap_or_default(),
                subtitle.unwrap_or_default(),
                extra_json.unwrap_or_else(|| "{}".to_string()),
                now_ts()
            ],
        )
        .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let id = conn.last_insert_rowid();
        let sql = format!("{} WHERE id = ?1", FAVORITE_SELECT);
        let fav = conn.query_row(&sql, params![id], row_to_favorite).optional().ok().flatten();
        Ok(json!({ "favorited": true, "favorite": fav }))
    })();
    normalize_result(result)
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
pub fn play_progress_save(
    core: CoreState<'_>,
    item: MediaItem,
    line_index: i64,
    line_name: Option<String>,
    episode_index: i64,
    episode_name: Option<String>,
    url: String,
    position_sec: f64,
    duration_sec: f64,
    source: Option<String>,
) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        if item.key.trim().is_empty() || item.site_key.trim().is_empty() {
            return Err(IpcError::new(codes::INVALID_PARAM, "缺少影片标识"));
        }
        let position = if position_sec.is_finite() && position_sec > 0.0 { position_sec } else { 0.0 };
        let duration = if duration_sec.is_finite() && duration_sec > 0.0 { duration_sec } else { 0.0 };
        let status = if duration > 0.0 && (position >= duration * 0.95 || duration - position <= 3.0) { "finished" } else { "watching" };
        let item_json = serde_json::to_string(&item).unwrap_or_else(|_| "{}".to_string());
        let conn = core.db.lock().unwrap();
        conn.execute(
            "INSERT INTO watch_history (source_id, site_id, site_key, item_key, item_json, line_index, line_name, episode_index, episode_name, url, position_sec, duration_sec, status, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14) ON CONFLICT(site_key, item_key) DO UPDATE SET source_id = excluded.source_id, site_id = excluded.site_id, item_json = excluded.item_json, line_index = excluded.line_index, line_name = excluded.line_name, episode_index = excluded.episode_index, episode_name = excluded.episode_name, url = excluded.url, position_sec = excluded.position_sec, duration_sec = excluded.duration_sec, status = excluded.status, updated_at = excluded.updated_at",
            params![
                item.source_id,
                item.site_id,
                item.site_key,
                item.key,
                item_json,
                line_index,
                line_name.unwrap_or_default(),
                episode_index,
                episode_name.unwrap_or_default(),
                url,
                position,
                duration,
                status,
                now_ts()
            ],
        )
        .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let _ = source;
        let item_key = item.key.clone();
        drop(conn);
        core.emit("play:progress", json!({ "item_key": item_key, "position_sec": position, "duration_sec": duration, "persisted": true }));
        Ok(json!({ "status": status }))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn play_report_error(core: CoreState<'_>, site_key: String, error_code: u32, reason_type: String, line_index: Option<i64>) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        core.track(
            "play_error",
            "",
            &short_hash(&site_key),
            json!({ "error_code": error_code, "reason_type": reason_type.chars().take(32).collect::<String>(), "line_index": line_index.unwrap_or(0) }),
        );
        Ok(json!({}))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn history_list(core: CoreState<'_>, page: Option<u32>, page_size: Option<u32>) -> Resp<Page<WatchHistory>> {
    let core = core.inner();
    let result: AppResult<Page<WatchHistory>> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let page = page.unwrap_or(1).max(1);
        let page_size = page_size.unwrap_or(40).clamp(1, 120);
        let offset = (page as i64 - 1) * page_size as i64;
        let total: i64 = conn.query_row("SELECT COUNT(*) FROM watch_history", [], |r| r.get(0)).unwrap_or(0);
        let mut stmt = conn
            .prepare("SELECT id, source_id, site_id, site_key, item_key, item_json, line_index, line_name, episode_index, episode_name, url, position_sec, duration_sec, status, updated_at FROM watch_history ORDER BY updated_at DESC, id DESC LIMIT ?1 OFFSET ?2")
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let rows = stmt
            .query_map(params![page_size, offset], |r| {
                let item_key: String = r.get("item_key")?;
                let site_key: String = r.get("site_key")?;
                let item_json: String = r.get("item_json")?;
                let site_id: i64 = r.get("site_id")?;
                let source_id: i64 = r.get("source_id")?;
                let (item, available) = match serde_json::from_str::<MediaItem>(&item_json) {
                    Ok(mut m) => {
                        if m.key.is_empty() {
                            m.key = item_key.clone();
                        }
                        if m.site_key.is_empty() {
                            m.site_key = site_key.clone();
                        }
                        (m, true)
                    }
                    Err(_) => (
                        MediaItem {
                            key: item_key,
                            site_key,
                            site_id,
                            source_id,
                            title: "（记录不可用）".into(),
                            ..Default::default()
                        },
                        false,
                    ),
                };
                Ok(WatchHistory {
                    id: r.get("id")?,
                    item,
                    line_index: r.get("line_index")?,
                    line_name: r.get("line_name")?,
                    episode_index: r.get("episode_index")?,
                    episode_name: r.get("episode_name")?,
                    url: r.get("url")?,
                    position_sec: r.get("position_sec")?,
                    duration_sec: r.get("duration_sec")?,
                    status: r.get("status")?,
                    updated_at: r.get("updated_at")?,
                    available,
                })
            })
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let items: Vec<WatchHistory> = rows.flatten().collect();
        let page_count = ((total + page_size as i64 - 1) / page_size as i64).max(0) as u32;
        Ok(Page { items, page, page_size, total: total.max(0) as u64, page_count, has_more: (page as i64) * (page_size as i64) < total })
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn history_delete(core: CoreState<'_>, id: i64) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        conn.execute("DELETE FROM watch_history WHERE id = ?1", params![id])
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        Ok(json!({}))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn history_clear(core: CoreState<'_>, confirm: Option<bool>) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        if confirm != Some(true) {
            return Err(IpcError::new(codes::INVALID_PARAM, "清空观看历史需要二次确认"));
        }
        let conn = core.db.lock().unwrap();
        let removed = conn.execute("DELETE FROM watch_history", []).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        drop(conn);
        core.track("history_clear", "", "", json!({ "removed": removed }));
        Ok(json!({ "removed": removed }))
    })();
    normalize_result(result)
}

// ---------------------------------------------------------------------------
// Playback helpers / proxy / posters
// ---------------------------------------------------------------------------

#[tauri::command]
pub async fn play_resolve(
    core: CoreState<'_>,
    site_id: i64,
    item_key: Option<String>,
    line_index: Option<usize>,
    episode_index: Option<usize>,
    request_id: Option<String>,
) -> Result<Resp<PlayResolveResult>, IpcError> {
    let core = core.inner().clone();
    let result = async {
        ensure_compliance(&core)?;
        let _ = request_id;
        media::play_resolve(&core, site_id, item_key, line_index.unwrap_or(0), episode_index.unwrap_or(0)).await
    }
    .await;
    Ok(normalize_result(result))
}

#[tauri::command]
pub async fn proxy_session_open(core: CoreState<'_>, target_url: String, headers: Option<Value>, ua: Option<String>) -> Result<Resp<ProxyOpenResult>, IpcError> {
    let core = core.inner().clone();
    let result = async {
        ensure_compliance(&core)?;
        let hs = media::headers_value_to_vec(&headers);
        let ua_str = match ua.map(|s| s.trim().to_string()).filter(|s| !s.is_empty()) {
            Some(u) => u,
            None => net::default_ua(&core).await,
        };
        proxy::open_proxy_session(&core, target_url.trim(), hs, ua_str, false, 6 * 3600, true, false).await
    }
    .await;
    Ok(normalize_result(result))
}

#[tauri::command]
pub fn proxy_session_close(core: CoreState<'_>, session_id: String) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        proxy::close_proxy_session(core, &session_id);
        Ok(json!({}))
    })();
    normalize_result(result)
}

#[tauri::command]
pub async fn poster_fetch(core: CoreState<'_>, url: String, width: Option<u32>, site_id: Option<i64>) -> Result<Resp<PosterResult>, IpcError> {
    let core = core.inner().clone();
    let _ = width;
    let result = async {
        ensure_compliance(&core)?;
        proxy::poster_fetch(&core, url.trim().to_string(), site_id).await
    }
    .await;
    Ok(normalize_result(result))
}

#[tauri::command]
pub fn poster_cache_purge(core: CoreState<'_>, older_than_days: Option<u32>) -> Resp<PosterPurgeResult> {
    let core = core.inner();
    let result: AppResult<PosterPurgeResult> = (|| {
        ensure_compliance(core)?;
        Ok(proxy::poster_purge(core, older_than_days))
    })();
    normalize_result(result)
}

// ---------------------------------------------------------------------------
// External players
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn external_player_list_profiles(core: CoreState<'_>) -> Resp<Vec<ExternalPlayerProfile>> {
    let core = core.inner();
    let result: AppResult<Vec<ExternalPlayerProfile>> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        Ok(media::list_profiles(&conn))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn external_player_upsert_profile(core: CoreState<'_>, profile: ExternalPlayerInput) -> Resp<ExternalPlayerProfile> {
    let core = core.inner();
    let result: AppResult<ExternalPlayerProfile> = (|| {
        ensure_compliance(core)?;
        media::upsert_profile(core, profile)
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn external_player_delete_profile(core: CoreState<'_>, id: i64) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        media::delete_profile(core, id)?;
        Ok(json!({}))
    })();
    normalize_result(result)
}

#[tauri::command]
#[allow(clippy::too_many_arguments)]
pub async fn external_player_launch(
    core: CoreState<'_>,
    url: String,
    proxy_url: Option<String>,
    profile_id: Option<i64>,
    title: Option<String>,
    ua: Option<String>,
    headers: Option<Value>,
    position_sec: Option<f64>,
) -> Result<Resp<ExternalLaunchResult>, IpcError> {
    let core = core.inner().clone();
    let result = async {
        ensure_compliance(&core)?;
        let input = ExternalLaunchInput {
            url,
            proxy_url,
            profile_id,
            title: title.unwrap_or_default(),
            ua: ua.unwrap_or_default(),
            headers,
            position_sec: position_sec.unwrap_or(0.0),
        };
        let res = media::launch_external(&core, input).await;
        if res.is_ok() {
            core.track("external_play", "", "", json!({ "launched": true }));
        }
        res
    }
    .await;
    Ok(normalize_result(result))
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

const SETTING_KEYS: &[&str] = &[
    "theme",
    "reduce_motion",
    "autoplay",
    "resume_prompt",
    "perf_mode",
    "allow_lan_metadata",
    "default_ua",
    "view_mode",
    "sidebar_collapsed",
    "active_source_id",
    "active_site_id",
    "last_page",
];

#[tauri::command]
pub fn settings_get(core: CoreState<'_>, key: String) -> Resp<Value> {
    let core = core.inner();
    let k = key.trim();
    if !SETTING_KEYS.contains(&k) {
        return IpcError::new(codes::INVALID_PARAM, format!("未知设置项：{}", k)).into_resp();
    }
    let conn = core.db.lock().unwrap();
    let all = db::all_settings(&conn);
    let v = all.get(k).cloned().unwrap_or(Value::Null);
    Resp::ok(json!({ "value_json": v }))
}

#[tauri::command]
pub fn settings_set(core: CoreState<'_>, key: String, value_json: Value) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        let k = key.trim().to_ascii_lowercase();
        if k.contains("tls") || k.contains("insecure") || k.contains("verify") || k.contains("cert") {
            return Err(IpcError::new(codes::INVALID_PARAM, "禁止全局 TLS 开关：TLS 风险确认仅能针对单个配置源进行"));
        }
        if !SETTING_KEYS.contains(&k.as_str()) {
            return Err(IpcError::new(codes::INVALID_PARAM, format!("未知设置项：{}", k)));
        }
        let stored: Value = match k.as_str() {
            "theme" => {
                let s = value_json.as_str().unwrap_or("");
                if !matches!(s, "deep" | "light" | "system") {
                    return Err(IpcError::new(codes::INVALID_PARAM, "theme 只能是 deep / light / system"));
                }
                json!(s)
            }
            "reduce_motion" | "autoplay" | "resume_prompt" | "perf_mode" | "allow_lan_metadata" | "sidebar_collapsed" => {
                let Some(b) = value_json.as_bool() else {
                    return Err(IpcError::new(codes::INVALID_PARAM, format!("{} 必须是布尔值", k)));
                };
                json!(b)
            }
            "default_ua" => {
                let s = value_json.as_str().ok_or_else(|| IpcError::new(codes::INVALID_PARAM, "default_ua 必须是字符串"))?;
                if s.chars().count() > 512 || s.chars().any(|c| c.is_control()) {
                    return Err(IpcError::new(codes::INVALID_PARAM, "default_ua 过长或包含非法字符"));
                }
                json!(s.trim())
            }
            "view_mode" => {
                let s = value_json.as_str().unwrap_or("");
                if !matches!(s, "poster" | "list") {
                    return Err(IpcError::new(codes::INVALID_PARAM, "view_mode 只能是 poster / list"));
                }
                json!(s)
            }
            "active_source_id" | "active_site_id" => {
                let n = value_json.as_i64().or_else(|| value_json.as_str().and_then(|s| s.parse::<i64>().ok())).unwrap_or(-1);
                if n < 0 {
                    return Err(IpcError::new(codes::INVALID_PARAM, format!("{} 必须是非负整数", k)));
                }
                json!(n)
            }
            "last_page" => {
                let s: String = value_json.as_str().unwrap_or("").chars().filter(|c| !c.is_control()).take(200).collect();
                json!(s)
            }
            _ => return Err(IpcError::new(codes::INVALID_PARAM, "未知设置项")),
        };
        let conn = core.db.lock().unwrap();
        db::set_setting_raw(&conn, &k, &stored.to_string()).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        if !matches!(k.as_str(), "last_page" | "active_source_id" | "active_site_id") {
            db::track_event(&conn, "setting_change", "", "", &json!({ "key": k }));
        }
        drop(conn);
        if k == "last_page" {
            if let Some(s) = stored.as_str() {
                core.mark_last_page(s);
            }
        }
        Ok(json!({}))
    })();
    normalize_result(result)
}

// ---------------------------------------------------------------------------
// Trusted targets
// ---------------------------------------------------------------------------

#[tauri::command]
pub fn trusted_target_list(core: CoreState<'_>) -> Resp<Vec<TrustedTarget>> {
    let core = core.inner();
    let result: AppResult<Vec<TrustedTarget>> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        Ok(net::list_trusted(&conn))
    })();
    normalize_result(result)
}

fn valid_hostname(host: &str) -> bool {
    !host.is_empty()
        && host.len() <= 253
        && host.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'))
        && !host.starts_with('.')
        && !host.ends_with('.')
        && !host.contains("..")
}

fn validate_trusted_target(raw: &str) -> AppResult<String> {
    let t = raw.trim().to_ascii_lowercase();
    if t.is_empty() || t.len() > 255 {
        return Err(IpcError::new(codes::INVALID_PARAM, "受信任目标不能为空"));
    }
    if t.contains("://") || t.contains(' ') || t.contains('*') && !t.starts_with("*.") {
        return Err(IpcError::new(codes::INVALID_PARAM, "请输入主机名、*.域名 或 IPv4 CIDR（如 192.168.1.0/24）"));
    }
    if net::is_cloud_metadata(&t) {
        return Err(IpcError::with_meta(codes::FORBIDDEN_TARGET, "云元数据地址永不放行", json!({ "target": t })));
    }
    if let Some((base, bits_s)) = t.split_once('/') {
        let Ok(ip) = base.parse::<std::net::Ipv4Addr>() else {
            return Err(IpcError::new(codes::INVALID_PARAM, "CIDR 仅支持 IPv4 网段，例如 192.168.1.0/24"));
        };
        let Ok(bits) = bits_s.parse::<u32>() else {
            return Err(IpcError::new(codes::INVALID_PARAM, "CIDR 前缀长度无效"));
        };
        if !(8..=32).contains(&bits) {
            return Err(IpcError::new(codes::INVALID_PARAM, "CIDR 前缀长度需在 8 到 32 之间"));
        }
        if !net::is_private_ip(std::net::IpAddr::V4(ip)) {
            return Err(IpcError::new(codes::INVALID_PARAM, "仅支持内网/本机地址段"));
        }
        if net::host_matches_target("169.254.169.254", &t) || net::host_matches_target("100.100.100.200", &t) {
            return Err(IpcError::with_meta(codes::FORBIDDEN_TARGET, "该网段包含云元数据地址，永不放行", json!({ "target": t })));
        }
        return Ok(format!("{}/{}", ip, bits));
    }
    if let Some(suffix) = t.strip_prefix("*.") {
        if !valid_hostname(suffix) || suffix.contains('*') {
            return Err(IpcError::new(codes::INVALID_PARAM, "通配域名格式无效，例如 *.nas.local"));
        }
        if net::is_cloud_metadata(suffix) {
            return Err(IpcError::with_meta(codes::FORBIDDEN_TARGET, "云元数据地址永不放行", json!({ "target": t })));
        }
        return Ok(t);
    }
    if t.parse::<std::net::IpAddr>().is_ok() {
        return Ok(t);
    }
    if !valid_hostname(&t) {
        return Err(IpcError::new(codes::INVALID_PARAM, "主机名格式无效"));
    }
    Ok(t)
}

fn normalize_scope(scope: Option<String>) -> AppResult<String> {
    let s = scope.unwrap_or_else(|| "both".to_string()).trim().to_ascii_lowercase();
    let norm = match s.as_str() {
        "" | "both" | "all" => "both",
        "config_metadata" | "metadata" | "config" => "config_metadata",
        "media_playback" | "media" | "playback" => "media_playback",
        _ => return Err(IpcError::new(codes::INVALID_PARAM, "scope 只能是 config_metadata / media_playback / both")),
    };
    Ok(norm.to_string())
}

#[tauri::command]
pub fn trusted_target_add(core: CoreState<'_>, target: String, scope: Option<String>, note: Option<String>) -> Resp<TrustedTarget> {
    let core = core.inner();
    let result: AppResult<TrustedTarget> = (|| {
        ensure_compliance(core)?;
        let t = validate_trusted_target(&target)?;
        let sc = normalize_scope(scope)?;
        let note: String = note.unwrap_or_default().chars().filter(|c| !c.is_control()).take(200).collect();
        let conn = core.db.lock().unwrap();
        conn.execute(
            "INSERT INTO trusted_target (target, scope, note, created_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(target) DO UPDATE SET scope = excluded.scope, note = excluded.note",
            params![t, sc, note.trim(), now_ts()],
        )
        .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        db::track_event(&conn, "trusted_target_change", "", "", &json!({ "action": "add", "scope": sc }));
        conn.query_row(
            "SELECT id, target, scope, note, created_at FROM trusted_target WHERE target = ?1",
            params![t],
            |r| {
                Ok(TrustedTarget {
                    id: r.get(0)?,
                    target: r.get(1)?,
                    scope: r.get(2)?,
                    note: r.get(3)?,
                    created_at: r.get(4)?,
                })
            },
        )
        .optional()
        .ok()
        .flatten()
        .ok_or_else(|| IpcError::new(codes::DB_ERROR, "写入受信任目标失败"))
    })();
    normalize_result(result)
}

#[tauri::command]
pub fn trusted_target_remove(core: CoreState<'_>, id: i64) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        conn.execute("DELETE FROM trusted_target WHERE id = ?1", params![id])
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        db::track_event(&conn, "trusted_target_change", "", "", &json!({ "action": "remove" }));
        Ok(json!({}))
    })();
    normalize_result(result)
}

// ---------------------------------------------------------------------------
// Telemetry & diagnostics
// ---------------------------------------------------------------------------

fn csv_escape(s: &str) -> String {
    if s.contains(',') || s.contains('"') || s.contains('\n') || s.contains('\r') {
        format!("\"{}\"", s.replace('"', "\"\""))
    } else {
        s.to_string()
    }
}

#[tauri::command]
pub fn telemetry_export(core: CoreState<'_>, from: Option<i64>, to: Option<i64>) -> Resp<Value> {
    let core = core.inner();
    let result: AppResult<Value> = (|| {
        ensure_compliance(core)?;
        let conn = core.db.lock().unwrap();
        let mut sql = String::from("SELECT id, event_name, timestamp, source_hash, site_hash, params_json FROM telemetry_event WHERE 1 = 1");
        let mut vals: Vec<rusqlite::types::Value> = Vec::new();
        if let Some(f) = from {
            sql.push_str(" AND timestamp >= ?");
            vals.push(rusqlite::types::Value::Integer(f));
        }
        if let Some(t) = to {
            sql.push_str(" AND timestamp <= ?");
            vals.push(rusqlite::types::Value::Integer(t));
        }
        sql.push_str(" ORDER BY id ASC LIMIT 100000");
        let mut stmt = conn.prepare(&sql).map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let rows = stmt
            .query_map(params_from_iter(vals), |r| {
                Ok((
                    r.get::<_, i64>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, i64>(2)?,
                    r.get::<_, String>(3)?,
                    r.get::<_, String>(4)?,
                    r.get::<_, String>(5)?,
                ))
            })
            .map_err(|e| IpcError::new(codes::DB_ERROR, e.to_string()))?;
        let mut csv = String::from("id,event_name,timestamp,source_hash,site_hash,params_json\n");
        for (id, name, ts, sh, sith, pj) in rows.flatten() {
            csv.push_str(&format!(
                "{},{},{},{},{},{}\n",
                id,
                csv_escape(&name),
                ts,
                csv_escape(&sh),
                csv_escape(&sith),
                csv_escape(&pj)
            ));
        }
        Ok(json!({ "csv": csv }))
    })();
    normalize_result(result)
}

const CLIENT_EVENTS: &[&str] = &[
    "page_view",
    "play_start",
    "play_pause",
    "play_seek",
    "theme_change",
    "search_submit",
    "favorite_toggle",
    "external_play_request",
    "onboarding_step",
];

#[tauri::command]
pub fn telemetry_track(core: CoreState<'_>, event_name: String, params: Option<Value>) -> Resp<Value> {
    let core = core.inner();
    let name = event_name.trim();
    if !CLIENT_EVENTS.contains(&name) {
        return Resp::ok(json!({}));
    }
    // Sanitize params: only flat primitives with short keys/values, no plaintext titles/URLs.
    let mut clean = serde_json::Map::new();
    if let Some(Value::Object(map)) = params {
        for (k, v) in map.into_iter().take(10) {
            if k.len() > 32 || !k.chars().all(|c| c.is_ascii_alphanumeric() || c == '_') {
                continue;
            }
            match v {
                Value::Bool(b) => {
                    clean.insert(k, Value::Bool(b));
                }
                Value::Number(n) => {
                    clean.insert(k, Value::Number(n));
                }
                Value::String(s) => {
                    clean.insert(k, Value::String(s.chars().filter(|c| !c.is_control()).take(48).collect()));
                }
                _ => {}
            }
        }
    }
    let conn = core.db.lock().unwrap();
    db::track_event(&conn, name, "", "", &Value::Object(clean));
    Resp::ok(json!({}))
}

#[tauri::command]
pub fn system_diagnostics(core: CoreState<'_>) -> Resp<Diagnostics> {
    let core = core.inner();
    let result: AppResult<Diagnostics> = (|| {
        let (poster_files, cache_bytes) = proxy::poster_stats(core);
        let conn = core.db.lock().unwrap();
        let trusted_target_count: i64 = conn.query_row("SELECT COUNT(*) FROM trusted_target", [], |r| r.get(0)).unwrap_or(0);
        let source_count: i64 = conn.query_row("SELECT COUNT(*) FROM config_source", [], |r| r.get(0)).unwrap_or(0);
        let site_count: i64 = conn.query_row("SELECT COUNT(*) FROM site", [], |r| r.get(0)).unwrap_or(0);
        let proxy_port = *core.proxy.port.lock().unwrap();
        let db_bytes = std::fs::metadata(core.dir.join("sleetv.db")).map(|m| m.len()).unwrap_or(0);
        Ok(Diagnostics {
            app_version: env!("CARGO_PKG_VERSION").to_string(),
            os_version: os_version_string(),
            webview2_version: webview2_version_string(),
            db_path: core.dir.join("sleetv.db").to_string_lossy().to_string(),
            log_path: core.dir.join("logs").to_string_lossy().to_string(),
            data_dir: core.dir.to_string_lossy().to_string(),
            cache_bytes: cache_bytes + db_bytes,
            poster_files,
            trusted_target_count,
            proxy_port,
            source_count,
            site_count,
        })
    })();
    normalize_result(result)
}

// ---------------------------------------------------------------------------
// Android Spider Runtime management
// ---------------------------------------------------------------------------

#[tauri::command]
pub async fn spider_runtime_status(core: CoreState<'_>) -> Result<Resp<Value>, IpcError> {
    let core = core.inner().clone();
    Ok(Resp::ok(crate::spider::runtime_status(&core).await))
}

#[tauri::command]
pub async fn spider_runtime_start(core: CoreState<'_>) -> Result<Resp<Value>, IpcError> {
    let core = core.inner().clone();
    let result: AppResult<Value> = async {
        ensure_compliance(&core)?;
        crate::spider::runtime_start(&core).await
    }
    .await;
    Ok(normalize_result(result))
}

#[tauri::command]
pub async fn spider_runtime_stop(core: CoreState<'_>) -> Result<Resp<Value>, IpcError> {
    let core = core.inner().clone();
    let result: AppResult<Value> = async {
        ensure_compliance(&core)?;
        crate::spider::runtime_stop(&core).await
    }
    .await;
    Ok(normalize_result(result))
}

#[tauri::command]
pub async fn spider_runtime_restart(core: CoreState<'_>) -> Result<Resp<Value>, IpcError> {
    let core = core.inner().clone();
    let result: AppResult<Value> = async {
        ensure_compliance(&core)?;
        crate::spider::runtime_restart(&core).await
    }
    .await;
    Ok(normalize_result(result))
}
