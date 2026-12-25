import { call } from './ipc';
import type { Detail, MediaItem } from '../types';

/** Focus must rest on a card this long before its detail starts loading (avoids a
 *  queue of spider calls while the user is just passing over cards with the remote). */
const PREFETCH_DELAY_MS = 120;
/** Title-only recommendation cards resolve through a cross-site search; wait a bit
 *  longer before speculatively starting that heavier work. */
const HEAVY_PREFETCH_DELAY_MS = 240;
/** Don't ask again for the same item this soon; the backend memory cache handles the rest. */
const RECENT_MS = 60_000;

const timers = new Map<string, ReturnType<typeof setTimeout>>();
const recent = new Map<string, number>();
/** Only one speculative cross-site search at a time so card traversal cannot flood it. */
let heavyInFlight = 0;

function keyOf(siteId: number, itemKey: string): string {
  return `${siteId}:${itemKey}`;
}

function isHeavyKey(itemKey: string): boolean {
  return itemKey.trim().startsWith('msearch:');
}

function canPrefetch(siteId: number, itemKey: string): boolean {
  if (!(siteId > 0)) return false;
  return itemKey.trim().length > 0;
}

function pruneRecent(now: number): void {
  if (recent.size <= 300) return;
  for (const [k, t] of recent) {
    if (now - t > RECENT_MS) recent.delete(k);
  }
  // Still large: drop the oldest entries in insertion order.
  if (recent.size > 300) {
    const excess = recent.size - 200;
    let i = 0;
    for (const k of recent.keys()) {
      if (i++ >= excess) break;
      recent.delete(k);
    }
  }
}

export function prefetchDetailByKey(siteId: number, itemKey: string): void {
  if (!canPrefetch(siteId, itemKey)) return;
  const key = keyOf(siteId, itemKey);
  const now = Date.now();
  const last = recent.get(key);
  if (last !== undefined && now - last < RECENT_MS) return;
  if (timers.has(key)) return;
  const heavy = isHeavyKey(itemKey);
  const timer = setTimeout(() => {
    timers.delete(key);
    const t = Date.now();
    const prev = recent.get(key);
    if (prev !== undefined && t - prev < RECENT_MS) return;
    if (heavy && heavyInFlight >= 1) return;
    recent.set(key, t);
    pruneRecent(t);
    if (heavy) heavyInFlight++;
    // Fire-and-forget: fills the backend memory + disk detail cache so opening the
    // Detail page (or switching to this source) renders its lines immediately.
    call<Detail>('vod_detail', { siteId, itemKey })
      .then(() => {
        recent.set(key, Date.now());
      })
      .catch(() => {})
      .finally(() => {
        if (heavy) heavyInFlight = Math.max(0, heavyInFlight - 1);
      });
  }, heavy ? HEAVY_PREFETCH_DELAY_MS : PREFETCH_DELAY_MS);
  timers.set(key, timer);
}

export function cancelPrefetch(siteId: number, itemKey: string): void {
  const key = keyOf(siteId, itemKey);
  const t = timers.get(key);
  if (t !== undefined) {
    clearTimeout(t);
    timers.delete(key);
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
