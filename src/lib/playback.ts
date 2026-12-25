// Playback preferences, per-title memory and intro/outro skip configuration.
//
// Everything here is persisted in localStorage so the desktop app keeps its
// settings across restarts without touching the SQLite settings whitelist:
//   sleetv:player-prefs   global defaults (default speed, default skip modes)
//   sleetv:title-memory   per-title source/line/rate memory keyed by title+year
//   sleetv:skip-map-v2    per-title skip ranges and modes keyed by title+year
// Legacy data (`sleetv:rate` and `sleetv:skip:<site>:<key>`) is read for
// backward compatibility and migrated on first save.

import type { MediaItem } from '../types';

export type SkipMode = 'off' | 'prompt' | 'auto';
export const SKIP_MODES: SkipMode[] = ['off', 'prompt', 'auto'];
export const SKIP_MODE_LABEL: Record<SkipMode, string> = {
  off: '关闭',
  prompt: '提示',
  auto: '自动',
};

/** Speeds offered in the player menu and in settings. */
export const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
export const DEFAULT_RATE = 1;

export interface PlayerPrefs {
  /** Default speed for titles without their own remembered speed. */
  defaultRate: number;
  defaultIntroMode: SkipMode;
  defaultOutroMode: SkipMode;
}

export const DEFAULT_PLAYER_PREFS: PlayerPrefs = {
  defaultRate: DEFAULT_RATE,
  defaultIntroMode: 'off',
  defaultOutroMode: 'off',
};

/** Stored override for a single title. Ranges are in seconds; 0 = unset. */
export interface SkipConfig {
  introStart: number;
  introEnd: number;
  outroStart: number;
  /** 0 means "until the end of the episode" (resolved with the video duration). */
  outroEnd: number;
  introMode: SkipMode;
  outroMode: SkipMode;
  /** Migrated from the pre-v2 config where the outro was "N seconds before the end". */
  legacyOutroBeforeEnd?: number;
  updatedAt: number;
}

/** Skip ranges resolved against an actual episode duration. */
export interface ResolvedSkip {
  introStart: number;
  introEnd: number;
  hasIntro: boolean;
  /** -1 when the range depends on the duration (legacy "seconds before end") and it is not known yet. */
  outroStart: number;
  /** 0 when the range end follows the episode duration. */
  outroEnd: number;
  hasOutro: boolean;
  introMode: SkipMode;
  outroMode: SkipMode;
}

export interface SourceMemory {
  site_id: number;
  site_key: string;
  site_name: string;
  source_id: number;
  source_name: string;
  item_key: string;
}

export interface TitleMemory {
  source?: SourceMemory;
  lineIndex?: number;
  lineName?: string;
  rate?: number;
  updatedAt: number;
}

const KEY_PREFS = 'sleetv:player-prefs';
const KEY_TITLE_MEMORY = 'sleetv:title-memory';
const KEY_SKIP_MAP = 'sleetv:skip-map-v2';
const KEY_LEGACY_RATE = 'sleetv:rate';
const MAX_ENTRIES = 300;

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function readJson<T>(key: string): T | null {
  const st = storage();
  if (!st) return null;
  try {
    const raw = st.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  const st = storage();
  if (!st) return;
  try {
    st.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable or quota exceeded: memory stays in React state */
  }
}

function removeKey(key: string): void {
  const st = storage();
  if (!st) return;
  try {
    st.removeItem(key);
  } catch {
    /* ignore */
  }
}

// ---------------------------------------------------------------------------
// Title identity
// ---------------------------------------------------------------------------

/** Normalized title used for identity matching (case/whitespace insensitive). */
export function normalizeTitle(title: string): string {
  return (title || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

/** First 4 digits of a year string, or '' when unknown. */
export function normalizeYear(year: string | undefined | null): string {
  const m = (year || '').match(/\d{4}/);
  return m ? m[0] : '';
}

/**
 * Reliable work identity: normalized title + year. The same work found on two
 * sources shares this key, while same-name works from different years do not.
 */
export function titleIdentity(item: Pick<MediaItem, 'title' | 'year'>): string {
  return `${normalizeTitle(item.title)}|${normalizeYear(item.year)}`;
}

function titleOnly(item: Pick<MediaItem, 'title'>): string {
  return normalizeTitle(item.title);
}

function isSkipMode(v: unknown): v is SkipMode {
  return v === 'off' || v === 'prompt' || v === 'auto';
}

export function isValidRate(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && SPEED_OPTIONS.some((s) => Math.abs(s - v) < 0.001);
}

// ---------------------------------------------------------------------------
// Global player preferences
// ---------------------------------------------------------------------------

export function readPlayerPrefs(): PlayerPrefs {
  const raw = readJson<Partial<PlayerPrefs>>(KEY_PREFS);
  const prefs: PlayerPrefs = { ...DEFAULT_PLAYER_PREFS };
  if (raw && typeof raw === 'object') {
    if (isValidRate(raw.defaultRate)) prefs.defaultRate = raw.defaultRate;
    if (isSkipMode(raw.defaultIntroMode)) prefs.defaultIntroMode = raw.defaultIntroMode;
    if (isSkipMode(raw.defaultOutroMode)) prefs.defaultOutroMode = raw.defaultOutroMode;
  }
  return prefs;
}

export function writePlayerPrefs(patch: Partial<PlayerPrefs>): PlayerPrefs {
  const next: PlayerPrefs = { ...readPlayerPrefs(), ...patch };
  if (!isValidRate(next.defaultRate)) next.defaultRate = DEFAULT_RATE;
  if (!isSkipMode(next.defaultIntroMode)) next.defaultIntroMode = 'off';
  if (!isSkipMode(next.defaultOutroMode)) next.defaultOutroMode = 'off';
  writeJson(KEY_PREFS, next);
  return next;
}

// ---------------------------------------------------------------------------
// Per-title memory: source, line and speed
// ---------------------------------------------------------------------------

function readMemoryMap(): Record<string, TitleMemory> {
  const raw = readJson<Record<string, TitleMemory>>(KEY_TITLE_MEMORY);
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function sanitizeMemory(raw: unknown): TitleMemory | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const out: TitleMemory = { updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : 0 };
  if (r.source && typeof r.source === 'object') {
    const s = r.source as Record<string, unknown>;
    if (typeof s.site_id === 'number' && typeof s.item_key === 'string' && s.item_key) {
      out.source = {
        site_id: s.site_id,
        site_key: typeof s.site_key === 'string' ? s.site_key : '',
        site_name: typeof s.site_name === 'string' ? s.site_name : '',
        source_id: typeof s.source_id === 'number' ? s.source_id : 0,
        source_name: typeof s.source_name === 'string' ? s.source_name : '',
        item_key: s.item_key,
      };
    }
  }
  if (typeof r.lineIndex === 'number' && Number.isFinite(r.lineIndex) && r.lineIndex >= 0) {
    out.lineIndex = Math.floor(r.lineIndex);
  }
  if (typeof r.lineName === 'string' && r.lineName) out.lineName = r.lineName;
  if (isValidRate(r.rate)) out.rate = r.rate;
  return out;
}

/** Exact identity lookup, falling back to title-only matches when year is missing. */
function lookupByIdentity<T>(map: Record<string, T>, item: Pick<MediaItem, 'title' | 'year'>): T | null {
  const exact = map[titleIdentity(item)];
  if (exact !== undefined) return exact;
  if (normalizeYear(item.year)) return null;
  const t = titleOnly(item);
  if (!t) return null;
  let best: T | null = null;
  let bestAt = -1;
  for (const [k, v] of Object.entries(map)) {
    if (k.split('|')[0] !== t) continue;
    const at = typeof (v as { updatedAt?: unknown })?.updatedAt === 'number' ? (v as { updatedAt: number }).updatedAt : 0;
    if (at > bestAt) {
      best = v;
      bestAt = at;
    }
  }
  return best;
}

function pruneMap<T extends { updatedAt?: number }>(map: Record<string, T>): void {
  const keys = Object.keys(map);
  if (keys.length <= MAX_ENTRIES) return;
  keys.sort((a, b) => (map[a]?.updatedAt ?? 0) - (map[b]?.updatedAt ?? 0));
  for (const k of keys.slice(0, keys.length - MAX_ENTRIES)) delete map[k];
}

export function readTitleMemory(item: Pick<MediaItem, 'title' | 'year'>): TitleMemory | null {
  const map = readMemoryMap();
  const hit = lookupByIdentity(map, item);
  return hit ? sanitizeMemory(hit) : null;
}

/** Merge a partial update into the title's memory entry and persist it. */
export function patchTitleMemory(item: Pick<MediaItem, 'title' | 'year'>, patch: Partial<TitleMemory>): TitleMemory {
  const map = readMemoryMap();
  const key = titleIdentity(item);
  const prev = sanitizeMemory(map[key]) ?? { updatedAt: 0 };
  const next: TitleMemory = { ...prev, ...patch, updatedAt: Date.now() };
  if (patch.source === undefined && 'source' in patch) delete next.source;
  map[key] = next;
  pruneMap(map);
  writeJson(KEY_TITLE_MEMORY, map);
  return next;
}

export function sourceMemoryOf(item: MediaItem): SourceMemory {
  return {
    site_id: item.site_id,
    site_key: item.site_key,
    site_name: item.site_name,
    source_id: item.source_id,
    source_name: item.source_name,
    item_key: item.key,
  };
}

/** Speed to use for a title: remembered per-title speed, else the global default. */
export function readTitleRate(item: Pick<MediaItem, 'title' | 'year'>): number {
  const mem = readTitleMemory(item);
  if (mem && isValidRate(mem.rate)) return mem.rate;
  const prefs = readPlayerPrefs();
  return isValidRate(prefs.defaultRate) ? prefs.defaultRate : DEFAULT_RATE;
}

export function saveTitleRate(item: Pick<MediaItem, 'title' | 'year'>, rate: number): void {
  const r = isValidRate(rate) ? rate : DEFAULT_RATE;
  patchTitleMemory(item, { rate: r });
  // Keep the legacy global key in sync for older builds reading it; new logic
  // never treats it as a default for unseen titles.
  const st = storage();
  if (st) {
    try {
      st.setItem(KEY_LEGACY_RATE, String(r));
    } catch {
      /* ignore */
    }
  }
}

// ---------------------------------------------------------------------------
// Intro / outro skip configuration
// ---------------------------------------------------------------------------

function readSkipMap(): Record<string, SkipConfig> {
  const raw = readJson<Record<string, SkipConfig>>(KEY_SKIP_MAP);
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function finiteNonNeg(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}

function sanitizeSkipConfig(raw: unknown): SkipConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const introStart = finiteNonNeg(r.introStart);
  let introEnd = finiteNonNeg(r.introEnd);
  const outroStart = finiteNonNeg(r.outroStart);
  const outroEnd = finiteNonNeg(r.outroEnd);
  if (introStart > 0 && introEnd > 0 && introEnd < introStart) introEnd = introStart;
  const legacy = finiteNonNeg(r.legacyOutroBeforeEnd);
  const cfg: SkipConfig = {
    introStart,
    introEnd: introEnd > introStart ? introEnd : introStart > 0 ? introStart : 0,
    outroStart,
    outroEnd,
    introMode: isSkipMode(r.introMode) ? r.introMode : 'off',
    outroMode: isSkipMode(r.outroMode) ? r.outroMode : 'off',
    updatedAt: typeof r.updatedAt === 'number' ? r.updatedAt : 0,
  };
  if (legacy > 0) cfg.legacyOutroBeforeEnd = legacy;
  return cfg;
}

function legacySkipKey(item: MediaItem): string {
  return `sleetv:skip:${item.site_key || item.site_id}:${item.key}`;
}

/** Config used when a title has no override: global default modes, no ranges. */
export function defaultSkipConfig(prefs: PlayerPrefs = readPlayerPrefs()): SkipConfig {
  return {
    introStart: 0,
    introEnd: 0,
    outroStart: 0,
    outroEnd: 0,
    introMode: prefs.defaultIntroMode,
    outroMode: prefs.defaultOutroMode,
    updatedAt: 0,
  };
}

/**
 * Read the effective skip config for a title. Stored v2 overrides win; a legacy
 * `{intro, outro, mode}` entry (keyed by site + item) is migrated on read.
 */
export function readSkipConfig(item: MediaItem, prefs: PlayerPrefs = readPlayerPrefs()): SkipConfig {
  const map = readSkipMap();
  const hit = lookupByIdentity(map, item);
  if (hit) {
    const cfg = sanitizeSkipConfig(hit);
    if (cfg) return cfg;
  }
  // Legacy migration: old watcher treated `intro` as the second at which the
  // intro ends and `outro` as seconds before the end, with one shared mode.
  const legacy = readJson<{ intro?: unknown; outro?: unknown; mode?: unknown }>(legacySkipKey(item));
  if (legacy && typeof legacy === 'object') {
    const intro = finiteNonNeg(legacy.intro);
    const outro = finiteNonNeg(legacy.outro);
    const mode: SkipMode = isSkipMode(legacy.mode) ? legacy.mode : 'off';
    const migrated: SkipConfig = {
      introStart: 0,
      introEnd: intro,
      outroStart: 0,
      outroEnd: 0,
      introMode: intro > 0 ? mode : prefs.defaultIntroMode,
      outroMode: outro > 0 ? mode : prefs.defaultOutroMode,
      updatedAt: Date.now(),
    };
    if (outro > 0) migrated.legacyOutroBeforeEnd = outro;
    map[titleIdentity(item)] = migrated;
    writeJson(KEY_SKIP_MAP, map);
    removeKey(legacySkipKey(item));
    return migrated;
  }
  return defaultSkipConfig(prefs);
}

/** True when the title has its own saved override (not just the global defaults). */
export function hasSkipOverride(item: Pick<MediaItem, 'title' | 'year'>): boolean {
  const map = readSkipMap();
  return lookupByIdentity(map, item) !== null;
}

export function writeSkipConfig(item: MediaItem, cfg: SkipConfig): void {
  const map = readSkipMap();
  const clean: SkipConfig = {
    introStart: finiteNonNeg(cfg.introStart),
    introEnd: finiteNonNeg(cfg.introEnd),
    outroStart: finiteNonNeg(cfg.outroStart),
    outroEnd: finiteNonNeg(cfg.outroEnd),
    introMode: isSkipMode(cfg.introMode) ? cfg.introMode : 'off',
    outroMode: isSkipMode(cfg.outroMode) ? cfg.outroMode : 'off',
    updatedAt: Date.now(),
  };
  map[titleIdentity(item)] = clean;
  pruneMap(map);
  writeJson(KEY_SKIP_MAP, map);
  removeKey(legacySkipKey(item));
}

/** Remove the per-title override so the title falls back to the global defaults. */
export function clearSkipConfig(item: MediaItem): void {
  const map = readSkipMap();
  const key = titleIdentity(item);
  if (key in map) {
    delete map[key];
    writeJson(KEY_SKIP_MAP, map);
  }
  if (!normalizeYear(item.year)) {
    const t = titleOnly(item);
    let changed = false;
    for (const k of Object.keys(map)) {
      if (k.split('|')[0] === t) {
        delete map[k];
        changed = true;
      }
    }
    if (changed) writeJson(KEY_SKIP_MAP, map);
  }
  removeKey(legacySkipKey(item));
}

/** Resolve configured ranges against the current episode duration. */
export function resolveSkip(cfg: SkipConfig, duration: number): ResolvedSkip {
  const dur = Number.isFinite(duration) && duration > 0 ? duration : 0;

  let introStart = finiteNonNeg(cfg.introStart);
  let introEnd = finiteNonNeg(cfg.introEnd);
  if (dur > 0) {
    introStart = Math.min(introStart, dur);
    introEnd = Math.min(introEnd, dur);
  }
  const hasIntro = introEnd > introStart + 0.5;
  if (!hasIntro) {
    introStart = 0;
    introEnd = 0;
  }

  let outroStart = finiteNonNeg(cfg.outroStart);
  let outroEnd = finiteNonNeg(cfg.outroEnd);
  const legacy = finiteNonNeg(cfg.legacyOutroBeforeEnd);
  if (legacy > 0 && outroStart <= 0) {
    // Legacy "skip the last N seconds": needs the duration to place the start.
    outroStart = dur > 0 ? Math.max(0, dur - legacy) : -1;
  }
  if (dur > 0) {
    if (outroStart >= 0) outroStart = Math.min(outroStart, dur);
    outroEnd = outroEnd > 0 ? Math.min(outroEnd, dur) : dur;
  }
  let hasOutro: boolean;
  if (outroStart < 0) hasOutro = false;
  else if (dur > 0) hasOutro = outroEnd > outroStart + 0.5 && outroStart < dur;
  else hasOutro = outroEnd > outroStart + 0.5 || (outroStart > 0 && outroEnd === 0);
  if (!hasOutro) {
    outroStart = 0;
    outroEnd = 0;
  }

  return {
    introStart,
    introEnd,
    hasIntro,
    outroStart,
    outroEnd,
    hasOutro,
    introMode: isSkipMode(cfg.introMode) ? cfg.introMode : 'off',
    outroMode: isSkipMode(cfg.outroMode) ? cfg.outroMode : 'off',
  };
}

/** End of the outro skip range in absolute seconds (duration when unset/unknown). */
export function outroBoundary(skip: ResolvedSkip, duration: number): number {
  if (!skip.hasOutro) return 0;
  if (skip.outroEnd > 0) return skip.outroEnd;
  return duration > 0 ? duration : 0;
}

// ---------------------------------------------------------------------------
// Time input helpers (HH:MM:SS / MM:SS)
// ---------------------------------------------------------------------------

/**
 * Parse `HH:MM:SS`, `MM:SS` or plain seconds. Returns null when the text is not
 * a valid non-negative time.
 */
export function parseTimeInput(raw: string): number | null {
  const s = (raw || '').trim().replace(/：/g, ':').replace(/\s+/g, '');
  if (!s) return 0;
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = Number(s);
    return Number.isFinite(n) ? Math.max(0, n) : null;
  }
  const parts = s.split(':');
  if (parts.length === 2) {
    if (!/^\d{1,4}$/.test(parts[0]) || !/^\d{1,2}$/.test(parts[1])) return null;
    const m = Number(parts[0]);
    const sec = Number(parts[1]);
    if (sec >= 60) return null;
    return m * 60 + sec;
  }
  if (parts.length === 3) {
    if (!/^\d{1,3}$/.test(parts[0]) || !/^\d{1,2}$/.test(parts[1]) || !/^\d{1,2}$/.test(parts[2])) return null;
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    const sec = Number(parts[2]);
    if (m >= 60 || sec >= 60) return null;
    return h * 3600 + m * 60 + sec;
  }
  return null;
}

/** Render seconds as `MM:SS` (or `HH:MM:SS` at one hour and above). */
export function formatTimeInput(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const total = Math.round(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  if (h > 0) return `${p(h)}:${p(m)}:${p(s)}`;
  return `${p(m)}:${p(s)}`;
}

export function formatRate(rate: number): string {
  const r = isValidRate(rate) ? rate : DEFAULT_RATE;
  return `${Number.isInteger(r) ? r.toFixed(1) : String(r)}×`;
}

/** Format seconds for display in error messages (e.g. `01:30` or `1:02:03`). */
export function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  if (h > 0) return `${p(h)}:${p(m)}:${p(s)}`;
  return `${p(m)}:${p(s)}`;
}

// ---------------------------------------------------------------------------
// Skip form draft + validation
// ---------------------------------------------------------------------------

export interface SkipDraft {
  introStart: string;
  introEnd: string;
  outroStart: string;
  outroEnd: string;
  introMode: SkipMode;
  outroMode: SkipMode;
}

export type SkipField = 'introStart' | 'introEnd' | 'outroStart' | 'outroEnd';
export type SkipErrors = Partial<Record<SkipField, string>>;

export interface SkipDraftResult {
  errors: SkipErrors;
  config: SkipConfig | null;
}

export function draftFromConfig(cfg: SkipConfig): SkipDraft {
  let outroStart = cfg.outroStart;
  if (cfg.legacyOutroBeforeEnd && outroStart <= 0) outroStart = 0;
  return {
    introStart: cfg.introStart > 0 ? formatTimeInput(cfg.introStart) : '',
    introEnd: cfg.introEnd > 0 ? formatTimeInput(cfg.introEnd) : '',
    outroStart: outroStart > 0 ? formatTimeInput(outroStart) : '',
    outroEnd: cfg.outroEnd > 0 ? formatTimeInput(cfg.outroEnd) : '',
    introMode: cfg.introMode,
    outroMode: cfg.outroMode,
  };
}

/**
 * Validate a draft against the current episode duration. Empty fields mean
 * "unset" (0). Returns field-level messages and, when valid, the config to save.
 */
export function validateSkipDraft(draft: SkipDraft, duration: number): SkipDraftResult {
  const errors: SkipErrors = {};
  const dur = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const FORMAT = '格式应为 HH:MM:SS 或 MM:SS';

  const read = (field: SkipField, raw: string): number => {
    const trimmed = (raw || '').trim();
    if (!trimmed) return 0;
    const v = parseTimeInput(trimmed);
    if (v === null) {
      errors[field] = FORMAT;
      return 0;
    }
    return v;
  };

  const introStart = read('introStart', draft.introStart);
  const introEnd = read('introEnd', draft.introEnd);
  const outroStart = read('outroStart', draft.outroStart);
  const outroEnd = read('outroEnd', draft.outroEnd);

  // --- intro ---
  if (!errors.introEnd) {
    if (introEnd <= 0) {
      if (draft.introMode !== 'off' || introStart > 0) errors.introEnd = '请填写片头结束时间';
    } else if (introEnd <= introStart) {
      errors.introEnd = '片头结束必须晚于片头开始';
    } else if (dur > 0 && introEnd > dur + 0.5) {
      errors.introEnd = `不能超过当前视频时长（${formatClock(dur)}）`;
    }
  }
  if (!errors.introStart && dur > 0 && introStart >= dur) {
    errors.introStart = `必须小于当前视频时长（${formatClock(dur)}）`;
  }

  // --- outro ---
  if (!errors.outroStart) {
    if (outroStart <= 0 && (outroEnd > 0 || draft.outroMode !== 'off')) {
      errors.outroStart = '请填写片尾开始时间';
    } else if (dur > 0 && outroStart >= dur) {
      errors.outroStart = `必须早于当前视频时长（${formatClock(dur)}）`;
    }
  }
  if (!errors.outroEnd) {
    if (outroEnd > 0 && outroStart > 0 && outroEnd <= outroStart) {
      errors.outroEnd = '片尾结束必须晚于片尾开始';
    } else if (dur > 0 && outroEnd > dur + 0.5) {
      errors.outroEnd = `不能超过当前视频时长（${formatClock(dur)}）`;
    }
  }
  if (
    !errors.introEnd &&
    !errors.outroStart &&
    introEnd > 0 &&
    outroStart > 0 &&
    outroStart < introEnd
  ) {
    errors.outroStart = '片尾开始不能早于片头结束';
  }

  if (Object.keys(errors).length > 0) return { errors, config: null };

  let introEndClean = introEnd;
  if (introEndClean > 0 && introEndClean <= introStart) introEndClean = 0;
  return {
    errors,
    config: {
      introStart: introStart > 0 ? introStart : 0,
      introEnd: introEndClean,
      outroStart: outroStart > 0 ? outroStart : 0,
      outroEnd: outroEnd > 0 ? outroEnd : 0,
      introMode: draft.introMode,
      outroMode: draft.outroMode,
      updatedAt: Date.now(),
    },
  };
}
