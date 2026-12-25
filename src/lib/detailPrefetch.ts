import { call } from './ipc';
import type { Detail, DetailPeek, MediaItem } from '../types';

/**
 * Speculative detail prefetch.
 *
 * Auto prefetch is intentionally OFF: hovering/focusing cards must not trigger
 * site requests. The backend already caches details and schedules real requests
 * by priority (click = user priority, background refresh = background). Keeping
 * this module wired behind the flag lets us re-enable cache-first idle prefetch
 * later without changing call sites.
 *
 * When enabled: dwell on a card for a while, ask the backend cache first
 * (`vod_detail_cache_peek`), and only issue an idle-priority (3) `vod_detail`
 * when the line list is missing or stale. The backend rejects priority 3 while
 * any foreground request is active, and a real click promotes the same cache
 * cell to user priority.
 */
export const AUTO_PREFETCH_ENABLED = false;
/** Focus must rest on a card this long before a cache peek is even attempted. */
const PREFETCH_DELAY_MS = 900;
/** Don't peek again for the same item this soon after a fresh cache hit. */
const RECENT_MS = 5 * 60_000;

const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** key -> request id for idle vod_detail calls currently in flight. */
const inFlight = new Map<string, string>();
const recent = new Map<string, number>();
let ridSeq = 0;

function keyOf(siteId: number, itemKey: string): string {
  return `${siteId}:${itemKey}`;
}

function canPrefetch(siteId: number, itemKey: string): boolean {
  if (!AUTO_PREFETCH_ENABLED) return false;
  if (!(siteId > 0)) return false;
  const key = itemKey.trim();
  if (!key) return false;
  // Title-only recommendation cards resolve via cross-site search; never prefetch them.
  if (key.startsWith('msearch:')) return false;
  return true;
}

function pruneRecent(now: number): void {
  if (recent.size <= 300) return;
  for (const [k, t] of recent) {
    if (now - t > RECENT_MS) recent.delete(k);
  }
  if (recent.size > 300) {
    const excess = recent.size - 200;
    let i = 0;
    for (const k of recent.keys()) {
      if (i++ >= excess) break;
      recent.delete(k);
    }
  }
}

async function runPrefetch(siteId: number, itemKey: string, key: string): Promise<void> {
  if (!AUTO_PREFETCH_ENABLED) return;
  const now = Date.now();
  const last = recent.get(key);
  if (last !== undefined && now - last < RECENT_MS) return;
  if (inFlight.has(key)) return;

  // Cache-first: ask the backend cache without touching any site runtime.
  let fresh = false;
  let hit = false;
  try {
    const peek = await call<DetailPeek>('vod_detail_cache_peek', { siteId, itemKey });
    hit = Boolean(peek?.detail);
    fresh = Boolean(peek?.detail && peek.lines_fresh);
  } catch {
    // Cache peek failed (compliance / disabled source): stay quiet.
    return;
  }
  if (fresh) {
    recent.set(key, Date.now());
    pruneRecent(Date.now());
    return;
  }
  if (inFlight.has(key)) return;
  void hit;

  const rid = `prefetch-${Date.now().toString(36)}-${++ridSeq}`;
  inFlight.set(key, rid);
  try {
    // Priority 3 = idle prefetch: the backend rejects it while the user is
    // actively browsing, and foreground work cancels a queued idle waiter.
    await call<Detail>('vod_detail', { siteId, itemKey, requestId: rid, priority: 3 });
    recent.set(key, Date.now());
    pruneRecent(Date.now());
  } catch {
    // Busy / cancelled / failed: leave it out of `recent` so a later dwell can retry.
  } finally {
    if (inFlight.get(key) === rid) inFlight.delete(key);
  }
}

export function prefetchDetailByKey(siteId: number, itemKey: string): void {
  if (!canPrefetch(siteId, itemKey)) return;
  const key = keyOf(siteId, itemKey);
  if (timers.has(key) || inFlight.has(key)) return;
  const now = Date.now();
  const last = recent.get(key);
  if (last !== undefined && now - last < RECENT_MS) return;
  const timer = setTimeout(() => {
    timers.delete(key);
    void runPrefetch(siteId, itemKey, key);
  }, PREFETCH_DELAY_MS);
  timers.set(key, timer);
}

export function cancelPrefetch(siteId: number, itemKey: string): void {
  const key = keyOf(siteId, itemKey);
  const t = timers.get(key);
  if (t !== undefined) {
    clearTimeout(t);
    timers.delete(key);
  }
  const rid = inFlight.get(key);
  if (rid !== undefined) {
    inFlight.delete(key);
    call('vod_detail_cancel', { requestId: rid }).catch(() => {});
  }
}

export function prefetchDetail(item: MediaItem | null | undefined): void {
  if (!item || item.is_folder) return;
  prefetchDetailByKey(item.site_id, item.key);
}

export function cancelDetailPrefetch(item: MediaItem | null | undefined): void {
  if (!item) return;
  cancelPrefetch(item.site_id, item.key);
}

/** Drop all pending/recent prefetch state (e.g. after the active config changes). */
export function resetPrefetchState(): void {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
  for (const rid of inFlight.values()) {
    call('vod_detail_cancel', { requestId: rid }).catch(() => {});
  }
  inFlight.clear();
  recent.clear();
}
