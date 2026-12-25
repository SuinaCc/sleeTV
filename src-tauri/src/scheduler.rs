//! Site-level request scheduler.
//!
//! TVBox / CatVod spiders are not safe to run concurrently for the same site:
//! the Guard Runtime serialises calls per spider instance with a non-fair JVM
//! monitor and its `playerContent`/`detailContent` calls can take many seconds,
//! while a per-call Node process is expensive. This scheduler gives every site
//! its own gate and chooses the next request by dynamic priority:
//!
//! * P0 — direct user action (clicked detail / play)
//! * P1 — browse/catalog/search request visible on screen
//! * P2 — background work (SWR refresh, title fallback, prewarm)
//! * P3 — idle speculative prefetch (skipped unless the app has been idle;
//!        cancelled as soon as a foreground request needs the slot)
//!
//! Waiters share an `AtomicU8` priority cell with the cache's flight table so a
//! click on an item whose prefetch is still queued raises that waiter's priority
//! (and therefore re-orders / spares it) without cancelling the work.

use crate::error::{codes, AppResult, IpcError};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicU8, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tokio::sync::Notify;

pub type PriorityCell = Arc<AtomicU8>;

pub const PRIO_USER: u8 = 0;
pub const PRIO_BROWSE: u8 = 1;
pub const PRIO_BACKGROUND: u8 = 2;
pub const PRIO_IDLE_PREFETCH: u8 = 3;

pub fn priority_cell(prio: u8) -> PriorityCell {
    Arc::new(AtomicU8::new(prio.min(PRIO_IDLE_PREFETCH)))
}

/// Minimum idle time before an idle-prefetch request is allowed to start.
const IDLE_BEFORE_PREFETCH: Duration = Duration::from_millis(1200);
/// After a Guard Runtime RPC times out the Java thread may still hold the
/// per-spider monitor; keep the site gate occupied briefly so the next call
/// does not queue inside GuardHost anyway.
const JAVA_TIMEOUT_QUARANTINE: Duration = Duration::from_secs(5);

#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug)]
pub enum SchedKind {
    Java,
    Js,
    Http,
}

impl SchedKind {
    fn idx(self) -> usize {
        match self {
            SchedKind::Java => 0,
            SchedKind::Js => 1,
            SchedKind::Http => 2,
        }
    }
    pub fn as_str(self) -> &'static str {
        match self {
            SchedKind::Java => "java",
            SchedKind::Js => "js",
            SchedKind::Http => "http",
        }
    }
    /// Concurrent calls allowed across all sites.
    pub fn global_cap(self) -> usize {
        match self {
            SchedKind::Java => 8,
            SchedKind::Js => 12,
            SchedKind::Http => 12,
        }
    }
    /// Per-site gate family: Java/JS spiders share one serial gate per site,
    /// plain Maccms HTTP requests may overlap a few pages per site.
    fn gate(self) -> u8 {
        match self {
            SchedKind::Java | SchedKind::Js => 0,
            SchedKind::Http => 1,
        }
    }
    fn site_cap(self) -> usize {
        match self {
            SchedKind::Java | SchedKind::Js => 1,
            SchedKind::Http => 3,
        }
    }
}

const STATE_QUEUED: u8 = 0;
const STATE_GRANTED: u8 = 1;
const STATE_CANCELLED: u8 = 2;

struct Waiter {
    kind: SchedKind,
    site_id: i64,
    priority: PriorityCell,
    seq: u64,
    group: Option<String>,
    state: AtomicU8,
    notify: Notify,
}

struct Inner {
    seq: u64,
    global_running: [usize; 3],
    site_running: HashMap<(i64, u8), usize>,
    waiters: Vec<Arc<Waiter>>,
    active_fg: usize,
    last_fg_activity: Instant,
    granted_total: u64,
    cancelled_total: u64,
    skipped_idle_total: u64,
    quarantined_total: u64,
}

impl Inner {
    fn fg_prio(p: u8) -> bool {
        p <= PRIO_BACKGROUND
    }

    fn dispatch(&mut self) {
        loop {
            let mut best: Option<(usize, u8, u64)> = None;
            for (i, w) in self.waiters.iter().enumerate() {
                if w.state.load(Ordering::SeqCst) != STATE_QUEUED {
                    continue;
                }
                let k = w.kind;
                if self.global_running[k.idx()] >= k.global_cap() {
                    continue;
                }
                let sr = *self.site_running.get(&(w.site_id, k.gate())).unwrap_or(&0);
                if sr >= k.site_cap() {
                    continue;
                }
                let p = w.priority.load(Ordering::SeqCst);
                let better = match best {
                    None => true,
                    Some((_, bp, bs)) => (p, w.seq) < (bp, bs),
                };
                if better {
                    best = Some((i, p, w.seq));
                }
            }
            let Some((i, p, _)) = best else {
                break;
            };
            let w = self.waiters.swap_remove(i);
            if w
                .state
                .compare_exchange(STATE_QUEUED, STATE_GRANTED, Ordering::SeqCst, Ordering::SeqCst)
                .is_err()
            {
                continue;
            }
            self.global_running[w.kind.idx()] += 1;
            *self.site_running.entry((w.site_id, w.kind.gate())).or_insert(0) += 1;
            if Self::fg_prio(p) {
                self.active_fg += 1;
                self.last_fg_activity = Instant::now();
            }
            self.granted_total += 1;
            w.notify.notify_one();
        }
        self.waiters.retain(|w| w.state.load(Ordering::SeqCst) == STATE_QUEUED);
    }
}

pub struct SiteScheduler {
    inner: Mutex<Inner>,
}

impl SiteScheduler {
    pub fn new() -> Self {
        Self {
            inner: Mutex::new(Inner {
                seq: 0,
                global_running: [0; 3],
                site_running: HashMap::new(),
                waiters: Vec::new(),
                active_fg: 0,
                last_fg_activity: Instant::now(),
                granted_total: 0,
                cancelled_total: 0,
                skipped_idle_total: 0,
                quarantined_total: 0,
            }),
        }
    }

    fn cancel_queued_prefetch_locked(inner: &mut Inner) -> usize {
        let mut n = 0usize;
        for w in inner.waiters.iter() {
            if w.priority.load(Ordering::SeqCst) >= PRIO_IDLE_PREFETCH
                && w.state
                    .compare_exchange(STATE_QUEUED, STATE_CANCELLED, Ordering::SeqCst, Ordering::SeqCst)
                    .is_ok()
            {
                w.notify.notify_one();
                n += 1;
            }
        }
        if n > 0 {
            inner.cancelled_total += n as u64;
            inner.waiters.retain(|w| w.state.load(Ordering::SeqCst) == STATE_QUEUED);
        }
        n
    }

    /// True when no foreground work is active or queued and the user has been
    /// idle long enough that a speculative prefetch makes sense.
    pub fn idle_for_prefetch(&self) -> bool {
        let inner = self.inner.lock().unwrap();
        if inner.active_fg > 0 {
            return false;
        }
        if inner
            .waiters
            .iter()
            .any(|w| w.state.load(Ordering::SeqCst) == STATE_QUEUED && w.priority.load(Ordering::SeqCst) <= PRIO_BACKGROUND)
        {
            return false;
        }
        inner.last_fg_activity.elapsed() >= IDLE_BEFORE_PREFETCH
    }

    /// Acquire a permit. The returned future is cancellation-safe: dropping it
    /// while queued removes the waiter and releases nothing.
    pub async fn acquire(
        self: &Arc<Self>,
        kind: SchedKind,
        site_id: i64,
        priority: PriorityCell,
        group: Option<String>,
    ) -> AppResult<Permit> {
        let p = priority.load(Ordering::SeqCst);
        if p >= PRIO_IDLE_PREFETCH {
            if !self.idle_for_prefetch() {
                let mut inner = self.inner.lock().unwrap();
                inner.skipped_idle_total += 1;
                return Err(IpcError::new(codes::CANCELLED, "当前正忙，已跳过空闲预取"));
            }
        }
        let waiter = {
            let mut inner = self.inner.lock().unwrap();
            if Inner::fg_prio(p) {
                SiteScheduler::cancel_queued_prefetch_locked(&mut inner);
                inner.last_fg_activity = Instant::now();
            }
            inner.seq += 1;
            let seq = inner.seq;
            let w = Arc::new(Waiter {
                kind,
                site_id,
                priority,
                seq,
                group,
                state: AtomicU8::new(STATE_QUEUED),
                notify: Notify::new(),
            });
            inner.waiters.push(w.clone());
            inner.dispatch();
            w
        };
        loop {
            let st = waiter.state.load(Ordering::SeqCst);
            if st == STATE_GRANTED {
                let was_fg = Inner::fg_prio(waiter.priority.load(Ordering::SeqCst));
                return Ok(Permit {
                    sched: self.clone(),
                    waiter,
                    was_fg,
                    quarantine: Mutex::new(None),
                    released: AtomicBool::new(false),
                });
            }
            if st == STATE_CANCELLED {
                return Err(IpcError::new(codes::CANCELLED, "请求已取消或让位于前台请求"));
            }
            // Ensure dispatch is attempted and wait for a state transition. The
            // per-waiter Notify stores a permit, so a grant/cancel that lands
            // between the check above and `notified().await` is not lost.
            self.inner.lock().unwrap().dispatch();
            let st2 = waiter.state.load(Ordering::SeqCst);
            if st2 == STATE_GRANTED {
                let was_fg = Inner::fg_prio(waiter.priority.load(Ordering::SeqCst));
                return Ok(Permit {
                    sched: self.clone(),
                    waiter,
                    was_fg,
                    quarantine: Mutex::new(None),
                    released: AtomicBool::new(false),
                });
            }
            if st2 == STATE_CANCELLED {
                return Err(IpcError::new(codes::CANCELLED, "请求已取消或让位于前台请求"));
            }
            // Drop any stale wake-up if the state was already terminal is handled above.
            waiter.notify.notified().await;
        }
    }

    /// Wake the dispatcher after a shared priority cell was lowered.
    pub fn kick(&self) {
        let mut inner = self.inner.lock().unwrap();
        inner.dispatch();
    }

    /// Cancel every queued (not yet running) waiter belonging to `group`.
    pub fn cancel_group(&self, group: &str) -> usize {
        if group.is_empty() {
            return 0;
        }
        let mut inner = self.inner.lock().unwrap();
        let mut n = 0usize;
        for w in inner.waiters.iter() {
            if w.group.as_deref() == Some(group)
                && w.state
                    .compare_exchange(STATE_QUEUED, STATE_CANCELLED, Ordering::SeqCst, Ordering::SeqCst)
                    .is_ok()
            {
                w.notify.notify_one();
                n += 1;
            }
        }
        if n > 0 {
            inner.cancelled_total += n as u64;
            inner.waiters.retain(|w| w.state.load(Ordering::SeqCst) == STATE_QUEUED);
        }
        inner.dispatch();
        n
    }

    fn release(&self, kind: SchedKind, site_id: i64, was_fg: bool) {
        let mut inner = self.inner.lock().unwrap();
        inner.global_running[kind.idx()] = inner.global_running[kind.idx()].saturating_sub(1);
        let key = (site_id, kind.gate());
        if let Some(v) = inner.site_running.get_mut(&key) {
            *v = v.saturating_sub(1);
            if *v == 0 {
                inner.site_running.remove(&key);
            }
        }
        if was_fg {
            inner.active_fg = inner.active_fg.saturating_sub(1);
            inner.last_fg_activity = Instant::now();
        }
        inner.dispatch();
    }

    pub fn stats(&self) -> Value {
        let inner = self.inner.lock().unwrap();
        let queued: Vec<&Arc<Waiter>> = inner
            .waiters
            .iter()
            .filter(|w| w.state.load(Ordering::SeqCst) == STATE_QUEUED)
            .collect::<Vec<_>>();
        let mut queued_by_kind = [0usize; 3];
        let mut queued_p3 = 0usize;
        for w in &queued {
            queued_by_kind[w.kind.idx()] += 1;
            if w.priority.load(Ordering::SeqCst) >= PRIO_IDLE_PREFETCH {
                queued_p3 += 1;
            }
        }
        let sites_busy: HashMap<String, usize> = inner
            .site_running
            .iter()
            .map(|((site, gate), n)| (format!("{}:{}", site, gate), *n))
            .collect();
        json!({
            "global_running": {
                "java": inner.global_running[0],
                "js": inner.global_running[1],
                "http": inner.global_running[2],
            },
            "caps": {
                "java": SchedKind::Java.global_cap(),
                "js": SchedKind::Js.global_cap(),
                "http": SchedKind::Http.global_cap(),
            },
            "queued": {
                "total": queued.len(),
                "java": queued_by_kind[0],
                "js": queued_by_kind[1],
                "http": queued_by_kind[2],
                "idle_prefetch": queued_p3,
            },
            "active_foreground": inner.active_fg,
            "idle_ms": inner.last_fg_activity.elapsed().as_millis() as i64,
            "idle_for_prefetch": inner.active_fg == 0 && inner.last_fg_activity.elapsed() >= IDLE_BEFORE_PREFETCH,
            "sites_busy": sites_busy,
            "granted_total": inner.granted_total,
            "cancelled_total": inner.cancelled_total,
            "skipped_idle_total": inner.skipped_idle_total,
            "quarantined_total": inner.quarantined_total,
        })
    }
}

impl Default for SiteScheduler {
    fn default() -> Self {
        Self::new()
    }
}

pub struct Permit {
    sched: Arc<SiteScheduler>,
    waiter: Arc<Waiter>,
    was_fg: bool,
    quarantine: Mutex<Option<Duration>>,
    released: AtomicBool,
}

impl Permit {
    /// Ask the scheduler to keep this site's gate occupied for `delay` after
    /// the permit is dropped (used after a Guard Runtime timeout, because the
    /// Java thread may still hold the spider monitor).
    pub fn quarantine(&self, delay: Duration) {
        let mut q = self.quarantine.lock().unwrap();
        if q.is_none() || q.map(|d| delay > d).unwrap_or(false) {
            *q = Some(delay);
        }
    }

    pub fn java_timeout_quarantine(&self) {
        self.quarantine(JAVA_TIMEOUT_QUARANTINE);
    }

    pub fn kind(&self) -> SchedKind {
        self.waiter.kind
    }
}

impl Drop for Permit {
    fn drop(&mut self) {
        if self.released.swap(true, Ordering::SeqCst) {
            return;
        }
        let delay = self.quarantine.lock().ok().and_then(|mut g| g.take());
        if let Some(d) = delay {
            if let Ok(handle) = tokio::runtime::Handle::try_current() {
                let sched = self.sched.clone();
                let kind = self.waiter.kind;
                let site_id = self.waiter.site_id;
                let was_fg = self.was_fg;
                if let Ok(mut inner) = sched.inner.lock() {
                    inner.quarantined_total += 1;
                }
                handle.spawn(async move {
                    tokio::time::sleep(d).await;
                    sched.release(kind, site_id, was_fg);
                });
                return;
            }
        }
        self.sched.release(self.waiter.kind, self.waiter.site_id, self.was_fg);
    }
}
