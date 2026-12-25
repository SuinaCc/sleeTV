//! Unified tiered cache for site data (details, catalogs, search, playback URLs).
//!
//! Mirrors the better parts of FongMi's `NetCache` and CatVodSpider's cache
//! guidance in one place:
//!
//! * per-namespace policy `{ fresh, stale_max, persist }`
//! * fresh hit / stale hit (served immediately, refreshed in the background)
//! * optional disk persistence (only for detail metadata / lines / categories)
//! * per-key single-flight locks + a shared priority cell for promotion
//! * background-refresh dedupe
//! * generation bump that wipes memory + disk in one step
//!
//! Playback URLs use a short, non-stale, non-persisted policy so a stale or
//! expired URL is never handed to the player.

use crate::scheduler::PriorityCell;
use crate::spider::md5_hex;
use crate::util::now_ms;
use serde::Serialize;
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, Weak};
use std::time::Duration;

#[derive(Clone, Copy, Debug)]
pub struct Policy {
    /// Entries younger than this are served as fresh without a refresh.
    pub fresh: Duration,
    /// Entries younger than this may be served while a refresh runs in the
    /// background. Set equal to `fresh` for "never serve stale".
    pub stale_max: Duration,
    /// Persist entries to disk across restarts.
    pub persist: bool,
}

pub const DETAIL_BASIC: Policy = Policy {
    fresh: Duration::from_secs(6 * 3600),
    stale_max: Duration::from_secs(7 * 24 * 3600),
    persist: true,
};
pub const DETAIL_LINES: Policy = Policy {
    fresh: Duration::from_secs(30 * 60),
    stale_max: Duration::from_secs(12 * 3600),
    persist: true,
};
pub const PLAY_URL: Policy = Policy {
    fresh: Duration::from_secs(50),
    stale_max: Duration::from_secs(50),
    persist: false,
};
pub const CATEGORIES: Policy = Policy {
    fresh: Duration::from_secs(600),
    stale_max: Duration::from_secs(3600),
    persist: true,
};
pub const CATALOG: Policy = Policy {
    fresh: Duration::from_secs(300),
    stale_max: Duration::from_secs(900),
    persist: false,
};
pub const SEARCH: Policy = Policy {
    fresh: Duration::from_secs(180),
    stale_max: Duration::from_secs(600),
    persist: false,
};

pub fn without_persist(p: Policy) -> Policy {
    Policy { persist: false, ..p }
}

// ---------------------------------------------------------------------------
// Key builders
// ---------------------------------------------------------------------------

fn key_hash(site_id: i64, item_key: &str) -> String {
    md5_hex(format!("{}:{}", site_id, item_key).as_bytes())
}

pub fn detail_basic_key(site_id: i64, item_key: &str) -> String {
    format!("detail_basic:{}:{}", site_id, key_hash(site_id, item_key))
}
pub fn detail_lines_key(site_id: i64, item_key: &str) -> String {
    format!("detail_lines:{}:{}", site_id, key_hash(site_id, item_key))
}
pub fn play_url_prefix(site_id: i64, item_key: &str) -> String {
    format!("play_url:{}:{}:", site_id, key_hash(site_id, item_key))
}
pub fn play_url_key(site_id: i64, item_key: &str, line_index: usize, episode_index: usize, raw_url: &str) -> String {
    format!(
        "{}{}:{}:{}",
        play_url_prefix(site_id, item_key),
        line_index,
        episode_index,
        md5_hex(raw_url.as_bytes())
    )
}
pub fn categories_key(site_id: i64) -> String {
    format!("categories:{}", site_id)
}
pub fn catalog_key(site_id: i64, category_id: &str, page: u32) -> String {
    format!("catalog:{}:{}:{}", site_id, md5_hex(category_id.as_bytes()), page)
}
pub fn search_key(site_id: i64, keyword: &str, page: u32) -> String {
    let kw = keyword.trim().to_lowercase();
    format!("search:{}:{}:{}", site_id, md5_hex(kw.as_bytes()), page)
}

// ---------------------------------------------------------------------------
// Cache
// ---------------------------------------------------------------------------

const MAX_MEMORY_BYTES: usize = 32 * 1024 * 1024;
const MAX_MEMORY_ENTRIES: usize = 2048;

#[derive(Clone, Debug)]
pub struct Hit {
    pub value: Value,
    /// Younger than `policy.fresh`.
    pub fresh: bool,
    pub age_ms: u64,
}

#[derive(Serialize, Clone, Debug, Default)]
pub struct CacheStats {
    pub entries: usize,
    pub bytes: usize,
    pub hits: u64,
    pub stale_hits: u64,
    pub misses: u64,
    pub puts: u64,
    pub invalidations: u64,
    pub generation: u64,
}

struct MemEntry {
    value: Value,
    stored_ms: i64,
    bytes: usize,
    persist: bool,
    last_used: u64,
}

struct MemState {
    map: HashMap<String, MemEntry>,
    bytes: usize,
    clock: u64,
    writes_since_prune: u32,
}

pub struct TieredCache {
    dir: PathBuf,
    inner: Mutex<MemState>,
    flights: Mutex<HashMap<String, Arc<tokio::sync::Mutex<()>>>>,
    flight_priority: Mutex<HashMap<String, Weak<std::sync::atomic::AtomicU8>>>,
    refreshing: Mutex<HashSet<String>>,
    generation: AtomicU64,
    stat_hits: AtomicU64,
    stat_stale_hits: AtomicU64,
    stat_misses: AtomicU64,
    stat_puts: AtomicU64,
    stat_invalidations: AtomicU64,
}

impl TieredCache {
    pub fn new(dir: PathBuf) -> Self {
        let _ = std::fs::create_dir_all(&dir);
        Self {
            dir,
            inner: Mutex::new(MemState {
                map: HashMap::new(),
                bytes: 0,
                clock: 0,
                writes_since_prune: 0,
            }),
            flights: Mutex::new(HashMap::new()),
            flight_priority: Mutex::new(HashMap::new()),
            refreshing: Mutex::new(HashSet::new()),
            generation: AtomicU64::new(1),
            stat_hits: AtomicU64::new(0),
            stat_stale_hits: AtomicU64::new(0),
            stat_misses: AtomicU64::new(0),
            stat_puts: AtomicU64::new(0),
            stat_invalidations: AtomicU64::new(0),
        }
    }

    fn namespace(key: &str) -> &str {
        key.split(':').next().unwrap_or("misc")
    }

    fn disk_path(&self, key: &str) -> PathBuf {
        let ns = Self::namespace(key);
        let ns = if ns.chars().all(|c| c.is_ascii_alphanumeric() || c == '_') { ns } else { "misc" };
        self.dir.join(ns).join(format!("{}.json", md5_hex(key.as_bytes())))
    }

    fn remove_disk(&self, key: &str) {
        let path = self.disk_path(key);
        let _ = std::fs::remove_file(path);
    }

    fn read_disk(&self, key: &str) -> Option<(Value, i64)> {
        let path = self.disk_path(key);
        let text = std::fs::read_to_string(&path).ok()?;
        let v: Value = serde_json::from_str(&text).ok()?;
        let stored_ms = v.get("stored_ms").and_then(|x| x.as_i64())?;
        let value = v.get("value")?.clone();
        Some((value, stored_ms))
    }

    fn write_disk(&self, key: &str, stored_ms: i64, value: &Value) {
        let path = self.disk_path(key);
        let Some(parent) = path.parent() else { return };
        if std::fs::create_dir_all(parent).is_err() {
            return;
        }
        let Ok(body) = serde_json::to_vec(&serde_json::json!({ "stored_ms": stored_ms, "value": value })) else {
            return;
        };
        let tmp = path.with_extension("json.tmp");
        if std::fs::write(&tmp, &body).is_ok() {
            let _ = std::fs::rename(&tmp, &path);
        }
    }

    fn maybe_prune_disk(&self, key: &str) {
        let ns = Self::namespace(key);
        let max_age = match ns {
            "detail_basic" => Duration::from_secs(7 * 24 * 3600),
            "detail_lines" => Duration::from_secs(24 * 3600),
            "categories" => Duration::from_secs(3600),
            _ => Duration::from_secs(24 * 3600),
        };
        let dir = self.dir.join(ns);
        let Ok(rd) = std::fs::read_dir(&dir) else { return };
        let now = std::time::SystemTime::now();
        for entry in rd.flatten() {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) != Some("json") {
                continue;
            }
            let Ok(meta) = entry.metadata() else { continue };
            let Ok(modified) = meta.modified() else { continue };
            if now.duration_since(modified).map(|d| d > max_age).unwrap_or(false) {
                let _ = std::fs::remove_file(path);
            }
        }
    }

    fn insert_mem(&self, key: &str, value: Value, stored_ms: i64, persist: bool, bytes: usize) {
        let mut st = self.inner.lock().unwrap();
        st.clock += 1;
        let clock = st.clock;
        if let Some(old) = st.map.remove(key) {
            st.bytes = st.bytes.saturating_sub(old.bytes);
        }
        st.bytes = st.bytes.saturating_add(bytes);
        st.map.insert(
            key.to_string(),
            MemEntry {
                value,
                stored_ms,
                bytes,
                persist,
                last_used: clock,
            },
        );
        while st.map.len() > MAX_MEMORY_ENTRIES || st.bytes > MAX_MEMORY_BYTES {
            let Some(victim) = st
                .map
                .iter()
                .min_by_key(|(_, e)| e.last_used)
                .map(|(k, _)| k.clone())
            else {
                break;
            };
            if let Some(removed) = st.map.remove(&victim) {
                st.bytes = st.bytes.saturating_sub(removed.bytes);
            }
        }
    }

    /// Read an entry. Fresh entries are returned first; stale entries are
    /// returned only when the policy allows stale serving.
    pub fn get(&self, key: &str, policy: &Policy) -> Option<Hit> {
        let now = now_ms();
        let fresh_ms = policy.fresh.as_millis() as u64;
        let stale_ms = policy.stale_max.as_millis() as u64;
        let allow_stale = stale_ms > fresh_ms;

        let expired_persist = {
            let mut st = self.inner.lock().unwrap();
            let entry_snapshot = st.map.get(key).map(|e| {
                let age_ms = (now - e.stored_ms).max(0) as u64;
                let fresh = age_ms < fresh_ms;
                let stale_ok = allow_stale && age_ms < stale_ms;
                (e.value.clone(), age_ms, fresh, stale_ok, e.persist)
            });
            if let Some((value, age_ms, fresh, stale_ok, persist)) = entry_snapshot {
                if fresh || stale_ok {
                    st.clock += 1;
                    let clock = st.clock;
                    if let Some(e) = st.map.get_mut(key) {
                        e.last_used = clock;
                    }
                    drop(st);
                    if fresh {
                        self.stat_hits.fetch_add(1, Ordering::Relaxed);
                    } else {
                        self.stat_stale_hits.fetch_add(1, Ordering::Relaxed);
                    }
                    return Some(Hit { value, fresh, age_ms });
                }
                if let Some(removed) = st.map.remove(key) {
                    st.bytes = st.bytes.saturating_sub(removed.bytes);
                }
                Some(persist)
            } else {
                None
            }
        };

        if policy.persist {
            let disk_value = self.read_disk(key);
            if let Some((value, stored_ms)) = disk_value {
                let age_ms = (now - stored_ms).max(0) as u64;
                let fresh = age_ms < fresh_ms;
                let stale_ok = allow_stale && age_ms < stale_ms;
                if fresh || stale_ok {
                    let bytes = serde_json::to_vec(&value).map(|v| v.len()).unwrap_or(64);
                    self.insert_mem(key, value.clone(), stored_ms, true, bytes);
                    if fresh {
                        self.stat_hits.fetch_add(1, Ordering::Relaxed);
                    } else {
                        self.stat_stale_hits.fetch_add(1, Ordering::Relaxed);
                    }
                    return Some(Hit { value, fresh, age_ms });
                }
                self.remove_disk(key);
                self.stat_misses.fetch_add(1, Ordering::Relaxed);
                return None;
            }
            if expired_persist == Some(true) {
                self.remove_disk(key);
            }
        }
        self.stat_misses.fetch_add(1, Ordering::Relaxed);
        None
    }

    pub fn put(&self, key: &str, policy: &Policy, value: Value) {
        let stored_ms = now_ms();
        let bytes = serde_json::to_vec(&value).map(|v| v.len()).unwrap_or(64);
        self.insert_mem(key, value.clone(), stored_ms, policy.persist, bytes);
        self.stat_puts.fetch_add(1, Ordering::Relaxed);
        if policy.persist {
            self.write_disk(key, stored_ms, &value);
            let prune = {
                let mut st = self.inner.lock().unwrap();
                st.writes_since_prune += 1;
                if st.writes_since_prune >= 64 {
                    st.writes_since_prune = 0;
                    true
                } else {
                    false
                }
            };
            if prune {
                self.maybe_prune_disk(key);
            }
        }
    }

    pub fn invalidate(&self, key: &str) {
        {
            let mut st = self.inner.lock().unwrap();
            if let Some(removed) = st.map.remove(key) {
                st.bytes = st.bytes.saturating_sub(removed.bytes);
            }
        }
        self.remove_disk(key);
        self.stat_invalidations.fetch_add(1, Ordering::Relaxed);
    }

    pub fn invalidate_prefix(&self, prefix: &str) -> usize {
        let removed = {
            let mut st = self.inner.lock().unwrap();
            let keys: Vec<String> = st.map.keys().filter(|k| k.starts_with(prefix)).cloned().collect();
            for k in &keys {
                if let Some(e) = st.map.remove(k) {
                    st.bytes = st.bytes.saturating_sub(e.bytes);
                }
            }
            keys.len()
        };
        if removed > 0 {
            self.stat_invalidations.fetch_add(removed as u64, Ordering::Relaxed);
        }
        removed
    }

    /// Wipe memory + disk and bump the generation so runtime workers can be
    /// reset by callers.
    pub fn bump_generation(&self) -> u64 {
        {
            let mut st = self.inner.lock().unwrap();
            st.map.clear();
            st.bytes = 0;
        }
        let _ = std::fs::remove_dir_all(&self.dir);
        let _ = std::fs::create_dir_all(&self.dir);
        self.refreshing.lock().unwrap().clear();
        self.stat_invalidations.fetch_add(1, Ordering::Relaxed);
        self.generation.fetch_add(1, Ordering::SeqCst) + 1
    }

    pub fn generation(&self) -> u64 {
        self.generation.load(Ordering::SeqCst)
    }

    // --- single-flight helpers ---------------------------------------------

    pub fn flight_lock(&self, key: &str) -> Arc<tokio::sync::Mutex<()>> {
        let mut map = self.flights.lock().unwrap();
        if map.len() > 512 {
            map.retain(|_, v| Arc::strong_count(v) > 1);
        }
        map.entry(key.to_string())
            .or_insert_with(|| Arc::new(tokio::sync::Mutex::new(())))
            .clone()
    }

    pub fn release_flight(&self, key: &str, lock: &Arc<tokio::sync::Mutex<()>>) {
        let mut map = self.flights.lock().unwrap();
        if let Some(existing) = map.get(key) {
            if Arc::ptr_eq(existing, lock) && Arc::strong_count(existing) <= 2 {
                map.remove(key);
            }
        }
    }

    /// Register (or reuse) the shared priority cell for a cache key. A higher
    /// priority request (lower number) lowers the cell so an already-queued
    /// lower-priority waiter is promoted in place.
    pub fn priority_cell(&self, key: &str, requested: u8) -> PriorityCell {
        let mut map = self.flight_priority.lock().unwrap();
        if map.len() > 512 {
            map.retain(|_, w| w.strong_count() > 0);
        }
        if let Some(cell) = map.get(key).and_then(|w| w.upgrade()) {
            cell.fetch_min(requested, Ordering::SeqCst);
            return cell;
        }
        let cell = Arc::new(std::sync::atomic::AtomicU8::new(requested.min(3)));
        map.insert(key.to_string(), Arc::downgrade(&cell));
        cell
    }

    /// Promote a known in-flight key to a higher priority. Returns true when
    /// the cell existed and actually moved.
    pub fn promote(&self, key: &str, to: u8) -> bool {
        let map = self.flight_priority.lock().unwrap();
        if let Some(cell) = map.get(key).and_then(|w| w.upgrade()) {
            let prev = cell.fetch_min(to, Ordering::SeqCst);
            return prev > to;
        }
        false
    }

    // --- background refresh dedupe -----------------------------------------

    pub fn begin_refresh(&self, key: &str) -> bool {
        let mut set = self.refreshing.lock().unwrap();
        if set.len() > 256 {
            set.clear();
        }
        if set.contains(key) {
            false
        } else {
            set.insert(key.to_string());
            true
        }
    }

    pub fn end_refresh(&self, key: &str) {
        self.refreshing.lock().unwrap().remove(key);
    }

    pub fn stats(&self) -> CacheStats {
        let st = self.inner.lock().unwrap();
        CacheStats {
            entries: st.map.len(),
            bytes: st.bytes,
            hits: self.stat_hits.load(Ordering::Relaxed),
            stale_hits: self.stat_stale_hits.load(Ordering::Relaxed),
            misses: self.stat_misses.load(Ordering::Relaxed),
            puts: self.stat_puts.load(Ordering::Relaxed),
            invalidations: self.stat_invalidations.load(Ordering::Relaxed),
            generation: self.generation.load(Ordering::SeqCst),
        }
    }
}
