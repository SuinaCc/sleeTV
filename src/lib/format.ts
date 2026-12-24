export function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

/** Format seconds as mm:ss or h:mm:ss. */
export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Short human duration for metadata like "2 小时 14 分" or "45 分钟". */
export function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) return m > 0 ? `${h} 小时 ${m} 分` : `${h} 小时`;
  if (m > 0) return `${m} 分钟`;
  return `${total} 秒`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = bytes;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

export function formatDateTime(ts?: number | null): string {
  if (!ts) return '—';
  const d = new Date(ts * 1000);
  if (Number.isNaN(d.getTime())) return '—';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function timeAgo(ts?: number | null): string {
  if (!ts) return '';
  const now = Date.now() / 1000;
  const diff = Math.max(0, now - ts);
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} 天前`;
  const d = new Date(ts * 1000);
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

/** Deterministic 32-bit hash for strings. */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Tint class 1..8 from a seed string. */
export function tintClass(seed: string): string {
  const idx = (hashString(seed || 'sleetv') % 8) + 1;
  return `tint-${idx}`;
}

/** First 1-2 glyphs for degraded posters. */
export function posterInitial(title: string): string {
  const t = (title || '').trim();
  if (!t) return '?';
  const first = Array.from(t)[0];
  return /[A-Za-z0-9]/.test(first) ? first.toUpperCase() : first;
}

export function parseJsonSafe<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

/** Build a stable key for a media item (site + item key). */
export function itemIdentity(siteKey: string, itemKey: string): string {
  return `${siteKey}::${itemKey}`;
}

export function progressRatio(pos: number, dur: number): number {
  if (!Number.isFinite(pos) || !Number.isFinite(dur) || dur <= 0) return 0;
  return clamp(pos / dur, 0, 1);
}

export function isFinished(pos: number, dur: number): boolean {
  if (dur <= 0) return false;
  return pos >= dur * 0.95 || dur - pos <= 3;
}

/** Format a list of meta strings, dropping empties. */
export function joinMeta(parts: Array<string | undefined | null>, sep = ' · '): string {
  return parts.filter((p) => p && p.trim().length > 0).join(sep);
}
