use crate::model::*;
use crate::util::now_ts;
use rusqlite::{params, Connection, OptionalExtension, Row};
use serde_json::Value;
use std::path::Path;

pub const COMPLIANCE_VERSION: &str = "1.0";

pub fn open_db(dir: &Path) -> Result<Connection, String> {
    std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let path = dir.join("sleetv.db");
    let conn = Connection::open(&path).map_err(|e| e.to_string())?;
    conn.pragma_update(None, "journal_mode", "WAL").ok();
    conn.pragma_update(None, "foreign_keys", "ON").ok();
    conn.pragma_update(None, "synchronous", "NORMAL").ok();
    conn.execute_batch(SCHEMA).map_err(|e| e.to_string())?;
    // Lightweight migration for databases created by earlier builds.
    let has_col = conn
        .prepare("PRAGMA table_info(live_source)")
        .ok()
        .and_then(|mut s| {
            let names: Vec<String> = s
                .query_map([], |r| r.get::<_, String>(1))
                .ok()?
                .flatten()
                .collect();
            Some(names.iter().any(|n| n == "config_source_id"))
        })
        .unwrap_or(true);
    if !has_col {
        let _ = conn.execute("ALTER TABLE live_source ADD COLUMN config_source_id INTEGER NOT NULL DEFAULT 0", []);
    }
    // Spider runtime columns on `site` (added in 1.1 for TVBox csp_*/JS sites).
    for (col, ddl) in [
        ("ext", "ALTER TABLE site ADD COLUMN ext TEXT NOT NULL DEFAULT ''"),
        ("jar", "ALTER TABLE site ADD COLUMN jar TEXT NOT NULL DEFAULT ''"),
        ("spider", "ALTER TABLE site ADD COLUMN spider TEXT NOT NULL DEFAULT ''"),
    ] {
        let exists = conn
            .prepare("PRAGMA table_info(site)")
            .ok()
            .and_then(|mut st| {
                let names: Vec<String> = st.query_map([], |r| r.get::<_, String>(1)).ok()?.flatten().collect();
                Some(names.iter().any(|n| n == col))
            })
            .unwrap_or(true);
        if !exists {
            let _ = conn.execute(ddl, []);
        }
    }
    seed_external_profiles(&conn).map_err(|e| e.to_string())?;
    Ok(conn)
}

pub const SCHEMA: &str = r#"
CREATE TABLE IF NOT EXISTS config_source (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  source_type TEXT NOT NULL DEFAULT 'url',
  location TEXT NOT NULL DEFAULT '',
  raw_json TEXT NOT NULL DEFAULT '{}',
  enabled INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  parse_status TEXT NOT NULL DEFAULT 'ok',
  parse_error TEXT,
  site_count INTEGER NOT NULL DEFAULT 0,
  unavailable_site_count INTEGER NOT NULL DEFAULT 0,
  last_refresh_at INTEGER,
  tls_risk_acknowledged INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS site (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_source_id INTEGER NOT NULL,
  key TEXT NOT NULL,
  name TEXT NOT NULL,
  category_type TEXT NOT NULL DEFAULT 'vod',
  api_url TEXT NOT NULL DEFAULT '',
  api_type INTEGER NOT NULL DEFAULT 3,
  searchable INTEGER NOT NULL DEFAULT 1,
  filterable INTEGER NOT NULL DEFAULT 0,
  headers_json TEXT NOT NULL DEFAULT '{}',
  ext TEXT NOT NULL DEFAULT '',
  jar TEXT NOT NULL DEFAULT '',
  spider TEXT NOT NULL DEFAULT '',
  android_only_fields_ignored INTEGER NOT NULL DEFAULT 0,
  available INTEGER NOT NULL DEFAULT 1,
  unavailable_reason TEXT,
  enabled INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE(config_source_id, key)
);
CREATE TABLE IF NOT EXISTS live_source (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'url',
  location TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  config_source_id INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS live_group (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  live_source_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS live_channel (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  live_source_id INTEGER NOT NULL,
  group_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  stream_url TEXT NOT NULL,
  tvg_id TEXT NOT NULL DEFAULT '',
  logo TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_live_channel_source ON live_channel(live_source_id, group_id);
CREATE TABLE IF NOT EXISTS favorite (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL,
  source_id INTEGER NOT NULL DEFAULT 0,
  site_id INTEGER NOT NULL DEFAULT 0,
  site_key TEXT NOT NULL DEFAULT '',
  item_key TEXT NOT NULL,
  title TEXT NOT NULL,
  cover_url TEXT NOT NULL DEFAULT '',
  subtitle TEXT NOT NULL DEFAULT '',
  extra_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL DEFAULT 0,
  UNIQUE(target_type, item_key, site_key)
);
CREATE TABLE IF NOT EXISTS watch_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id INTEGER NOT NULL DEFAULT 0,
  site_id INTEGER NOT NULL DEFAULT 0,
  site_key TEXT NOT NULL DEFAULT '',
  item_key TEXT NOT NULL,
  item_json TEXT NOT NULL DEFAULT '{}',
  line_index INTEGER NOT NULL DEFAULT 0,
  line_name TEXT NOT NULL DEFAULT '',
  episode_index INTEGER NOT NULL DEFAULT 0,
  episode_name TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  position_sec REAL NOT NULL DEFAULT 0,
  duration_sec REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'watching',
  updated_at INTEGER NOT NULL DEFAULT 0,
  UNIQUE(site_key, item_key)
);
CREATE TABLE IF NOT EXISTS setting (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS trusted_target (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target TEXT NOT NULL UNIQUE,
  scope TEXT NOT NULL DEFAULT 'both',
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS external_player_profile (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  preset_key TEXT,
  name TEXT NOT NULL,
  executable_path TEXT NOT NULL DEFAULT '',
  args_template TEXT NOT NULL DEFAULT '{url}',
  enabled INTEGER NOT NULL DEFAULT 1,
  is_builtin INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS telemetry_event (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_name TEXT NOT NULL,
  timestamp INTEGER NOT NULL,
  source_hash TEXT NOT NULL DEFAULT '',
  site_hash TEXT NOT NULL DEFAULT '',
  params_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_telemetry_time ON telemetry_event(timestamp);
CREATE TABLE IF NOT EXISTS pan_account (
  provider TEXT PRIMARY KEY,
  credential TEXT NOT NULL DEFAULT '',
  extra TEXT NOT NULL DEFAULT '{}',
  label TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL DEFAULT 0
);
"#;

fn seed_external_profiles(conn: &Connection) -> rusqlite::Result<()> {
    let count: i64 = conn.query_row("SELECT COUNT(*) FROM external_player_profile WHERE is_builtin = 1", [], |r| r.get(0))?;
    if count > 0 {
        return Ok(());
    }
    let presets: [(&str, &str, &str); 5] = [
        ("potplayer", "PotPlayer", "{url}"),
        ("vlc", "VLC media player", "{url}"),
        ("mpv", "mpv", "{url}"),
        ("mpchc", "MPC-HC", "{url}"),
        ("system", "系统默认播放器", "{url}"),
    ];
    for (i, (key, name, args)) in presets.iter().enumerate() {
        conn.execute(
            "INSERT INTO external_player_profile (preset_key, name, executable_path, args_template, enabled, is_builtin, sort_order) VALUES (?1, ?2, '', ?3, 1, 1, ?4)",
            params![key, name, args, i as i64],
        )?;
    }
    Ok(())
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

pub fn get_setting_raw(conn: &Connection, key: &str) -> Option<String> {
    conn.query_row("SELECT value FROM setting WHERE key = ?1", params![key], |r| r.get::<_, String>(0)).optional().ok().flatten()
}

pub fn set_setting_raw(conn: &Connection, key: &str, value: &str) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO setting (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
        params![key, value, now_ts()],
    )?;
    Ok(())
}

pub fn get_setting_json(conn: &Connection, key: &str) -> Option<Value> {
    get_setting_raw(conn, key).and_then(|s| serde_json::from_str::<Value>(&s).ok())
}

pub fn get_setting_bool(conn: &Connection, key: &str, default: bool) -> bool {
    get_setting_json(conn, key).map(|v| crate::util::json_bool(&v, default)).unwrap_or(default)
}

pub fn get_setting_i64(conn: &Connection, key: &str, default: i64) -> i64 {
    get_setting_json(conn, key).and_then(|v| crate::util::json_i64(&v)).unwrap_or(default)
}

pub fn get_setting_str(conn: &Connection, key: &str, default: &str) -> String {
    get_setting_json(conn, key).map(|v| crate::util::json_str(&v)).unwrap_or_else(|| default.to_string())
}

pub fn all_settings(conn: &Connection) -> Value {
    let mut map = serde_json::Map::new();
    if let Ok(mut stmt) = conn.prepare("SELECT key, value FROM setting") {
        if let Ok(rows) = stmt.query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?))) {
            for (k, v) in rows.flatten() {
                if let Ok(parsed) = serde_json::from_str::<Value>(&v) {
                    map.insert(k, parsed);
                }
            }
        }
    }
    // defaults
    let defaults: [(&str, Value); 12] = [
        ("theme", serde_json::json!("deep")),
        ("reduce_motion", serde_json::json!(false)),
        ("autoplay", serde_json::json!(true)),
        ("resume_prompt", serde_json::json!(true)),
        ("perf_mode", serde_json::json!(false)),
        ("allow_lan_metadata", serde_json::json!(false)),
        ("default_ua", serde_json::json!("")),
        ("view_mode", serde_json::json!("poster")),
        ("sidebar_collapsed", serde_json::json!(false)),
        ("active_source_id", serde_json::json!(0)),
        ("active_site_id", serde_json::json!(0)),
        ("last_page", serde_json::json!("")),
    ];
    for (k, v) in defaults {
        map.entry(k.to_string()).or_insert(v);
    }
    Value::Object(map)
}

pub fn compliance_confirmed(conn: &Connection) -> bool {
    get_setting_bool(conn, "compliance_confirmed", false)
}

// ---------------------------------------------------------------------------
// Row mappers
// ---------------------------------------------------------------------------

pub fn row_to_source(r: &Row<'_>) -> rusqlite::Result<ConfigSourceView> {
    Ok(ConfigSourceView {
        id: r.get("id")?,
        name: r.get("name")?,
        source_type: r.get("source_type")?,
        location: r.get("location")?,
        enabled: r.get::<_, i64>("enabled")? != 0,
        sort_order: r.get("sort_order")?,
        parse_status: r.get("parse_status")?,
        parse_error: r.get("parse_error")?,
        site_count: r.get("site_count")?,
        unavailable_site_count: r.get("unavailable_site_count")?,
        last_refresh_at: r.get("last_refresh_at")?,
        tls_risk_acknowledged: r.get::<_, i64>("tls_risk_acknowledged")? != 0,
        created_at: r.get("created_at")?,
        live_count: r.get("live_count").unwrap_or(0),
    })
}

pub const SOURCE_SELECT: &str = "SELECT cs.id, cs.name, cs.source_type, cs.location, cs.enabled, cs.sort_order, cs.parse_status, cs.parse_error, cs.site_count, cs.unavailable_site_count, cs.last_refresh_at, cs.tls_risk_acknowledged, cs.created_at, (SELECT COUNT(*) FROM live_source ls WHERE ls.config_source_id = cs.id) AS live_count FROM config_source cs";

pub fn list_sources(conn: &Connection) -> Vec<ConfigSourceView> {
    let sql = format!("{} ORDER BY cs.sort_order ASC, cs.id ASC", SOURCE_SELECT);
    let mut out = Vec::new();
    if let Ok(mut stmt) = conn.prepare(&sql) {
        if let Ok(rows) = stmt.query_map([], row_to_source) {
            for r in rows.flatten() {
                out.push(r);
            }
        }
    }
    out
}

pub fn get_source(conn: &Connection, id: i64) -> Option<ConfigSourceView> {
    let sql = format!("{} WHERE cs.id = ?1", SOURCE_SELECT);
    conn.query_row(&sql, params![id], row_to_source).optional().ok().flatten()
}

pub const SITE_SELECT: &str = "SELECT id, config_source_id, key, name, category_type, api_url, api_type, searchable, filterable, headers_json, ext, jar, spider, android_only_fields_ignored, available, unavailable_reason, enabled, sort_order FROM site";

pub fn row_to_site(r: &Row<'_>) -> rusqlite::Result<SiteView> {
    Ok(SiteView {
        id: r.get("id")?,
        config_source_id: r.get("config_source_id")?,
        key: r.get("key")?,
        name: r.get("name")?,
        category_type: r.get("category_type")?,
        api_url: r.get("api_url")?,
        api_type: r.get("api_type")?,
        searchable: r.get::<_, i64>("searchable")? != 0,
        filterable: r.get::<_, i64>("filterable")? != 0,
        headers_json: r.get("headers_json")?,
        ext: r.get("ext").unwrap_or_default(),
        jar: r.get("jar").unwrap_or_default(),
        spider: r.get("spider").unwrap_or_default(),
        android_only_fields_ignored: r.get::<_, i64>("android_only_fields_ignored")? != 0,
        available: r.get::<_, i64>("available")? != 0,
        unavailable_reason: r.get("unavailable_reason")?,
        enabled: r.get::<_, i64>("enabled")? != 0,
        sort_order: r.get("sort_order")?,
    })
}

pub fn list_sites(conn: &Connection, source_id: Option<i64>) -> Vec<SiteView> {
    let mut out = Vec::new();
    let mapper = |r: &Row<'_>| row_to_site(r);
    if let Some(sid) = source_id {
        let sql = format!("{} WHERE config_source_id = ?1 ORDER BY sort_order ASC, id ASC", SITE_SELECT);
        if let Ok(mut stmt) = conn.prepare(&sql) {
            if let Ok(rows) = stmt.query_map(params![sid], mapper) {
                out.extend(rows.flatten());
            }
        }
    } else {
        let sql = format!("{} ORDER BY config_source_id ASC, sort_order ASC, id ASC", SITE_SELECT);
        if let Ok(mut stmt) = conn.prepare(&sql) {
            if let Ok(rows) = stmt.query_map([], mapper) {
                out.extend(rows.flatten());
            }
        }
    }
    out
}

pub fn get_site(conn: &Connection, site_id: i64) -> Option<SiteView> {
    let sql = format!("{} WHERE id = ?1", SITE_SELECT);
    conn.query_row(&sql, params![site_id], |r| row_to_site(r)).optional().ok().flatten()
}

/// Top-level `spider` declaration of a TVBox config (the shared Guard/CatVod plugin URL).
pub fn source_spider_of(conn: &Connection, source_id: i64) -> String {
    let raw: Option<String> = conn
        .query_row("SELECT raw_json FROM config_source WHERE id = ?1", params![source_id], |r| r.get(0))
        .optional()
        .ok()
        .flatten();
    raw.and_then(|t| serde_json::from_str::<Value>(&t).ok())
        .and_then(|v| v.get("spider").and_then(|s| s.as_str()).map(|s| s.to_string()))
        .unwrap_or_default()
}

pub fn site_ctx(conn: &Connection, site_id: i64) -> Option<(SiteView, ConfigSourceView, crate::adapters::SiteCtx)> {
    let site = get_site(conn, site_id)?;
    let source = get_source(conn, site.config_source_id)?;
    let ctx = crate::adapters::SiteCtx {
        site_id: site.id,
        site_key: site.key.clone(),
        site_name: site.name.clone(),
        api_url: site.api_url.clone(),
        source_id: source.id,
        source_name: source.name.clone(),
        headers_json: site.headers_json.clone(),
        tls_risk_acknowledged: source.tls_risk_acknowledged,
        api_type: site.api_type,
        ext: site.ext.clone(),
        jar: site.jar.clone(),
        spider: site.spider.clone(),
        source_spider: source_spider_of(conn, source.id),
    };
    Some((site, source, ctx))
}

pub fn track_event(conn: &Connection, event: &str, source_hash: &str, site_hash: &str, params: &Value) {
    let _ = conn.execute(
        "INSERT INTO telemetry_event (event_name, timestamp, source_hash, site_hash, params_json) VALUES (?1, ?2, ?3, ?4, ?5)",
        params![event, now_ts(), source_hash, site_hash, params.to_string()],
    );
}
