import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import Hls from 'hls.js';
import { getCurrentWindow } from '@tauri-apps/api/window';
import {
  AppWindow,
  CircleHelp,
  Clapperboard,
  Cloud,
  Layers,
  List,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Server,
  SkipBack,
  SkipForward,
  Star,
  TriangleAlert,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { call, errorCode, errorMessage, isTauri } from '../lib/ipc';
import { episodeDisplayName, episodeLabel } from '../lib/episode';
import { clamp, formatTime, tintClass } from '../lib/format';
import {
  SKIP_MODES,
  SKIP_MODE_LABEL,
  SPEED_OPTIONS,
  clearSkipConfig,
  defaultSkipConfig,
  draftFromConfig,
  formatClock,
  formatRate,
  formatTimeInput,
  hasSkipOverride,
  outroBoundary,
  parseTimeInput,
  patchTitleMemory,
  readPlayerPrefs,
  readSkipConfig,
  readTitleRate,
  resolveSkip,
  saveTitleRate,
  sourceMemoryOf,
  titleIdentity,
  validateSkipDraft,
  writeSkipConfig,
  type ResolvedSkip,
  type SkipConfig,
  type SkipDraft,
  type SkipErrors,
  type SkipField,
} from '../lib/playback';
import { useStore } from '../store';
import type {
  Detail,
  Favorite,
  LiveChannel,
  LiveDiagnose,
  LivePlayback,
  LivePlayerRequest,
  MediaItem,
  Page,
  PlayResolveResult,
  PlayerRequest,
  SiteRef,
  VodPlayerRequest,
} from '../types';
import { ExternalLaunch } from './ExternalLaunch';

const NEXT_COUNTDOWN = 8;
const MOCK_VOD_DURATION = 2580;

interface PlayerError {
  kind: 'resolve' | 'playback' | 'unsupported' | 'empty' | 'live' | 'live-unsupported';
  code: number;
  message: string;
  suggestion?: string;
  reasonType?: string;
}

interface VolumeState {
  volume: number;
  muted: boolean;
}

function readVolume(): VolumeState {
  try {
    const raw = localStorage.getItem('sleetv:volume');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VolumeState>;
      const volume = typeof parsed.volume === 'number' && Number.isFinite(parsed.volume) ? clamp(parsed.volume, 0, 1) : 1;
      return { volume, muted: Boolean(parsed.muted) };
    }
  } catch {
    /* ignore */
  }
  return { volume: 1, muted: false };
}

function reasonTypeForCode(code: number): string {
  if (code === 2001) return 'timeout';
  if (code === 1010 || code === 2002) return 'blocked';
  if (code >= 2000 && code < 3000) return 'network';
  if (code >= 3000 && code < 4000) return 'parse';
  if (code === 1002 || code === 1003) return 'unavailable';
  if (code === 1009) return 'tls';
  return 'playback';
}

// ---------------------------------------------------------------------------
// Vod player helpers: skip time input + source pool
// ---------------------------------------------------------------------------

type PanelTab = 'lines' | 'episodes' | 'skip';

interface SkipTimeFieldProps {
  field: SkipField;
  label: string;
  placeholder?: string;
  value: string;
  error?: string;
  onChange: (field: SkipField, value: string) => void;
  onStep: (field: SkipField, delta: number) => void;
  onNow: (field: SkipField) => void;
  onTest: (field: SkipField) => void;
}

/** One `HH:MM:SS`/`MM:SS` input with step buttons, "set current position" and test jump. */
function SkipTimeField({
  field,
  label,
  placeholder,
  value,
  error,
  onChange,
  onStep,
  onNow,
  onTest,
}: SkipTimeFieldProps) {
  return (
    <div className={`skip-field${error ? ' has-error' : ''}`}>
      <span className="skip-field-label">{label}</span>
      <div className="skip-field-row">
        <input
          className="input skip-input"
          type="text"
          inputMode="numeric"
          value={value}
          placeholder={placeholder ?? 'MM:SS'}
          spellCheck={false}
          autoComplete="off"
          aria-label={label}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(field, e.target.value)}
        />
        <div className="skip-field-btns">
          <button
            type="button"
            className="skip-mini"
            onClick={() => onStep(field, -5)}
            aria-label={`${label} 减少 5 秒`}
            title="减少 5 秒"
          >
            −5s
          </button>
          <button
            type="button"
            className="skip-mini"
            onClick={() => onStep(field, 5)}
            aria-label={`${label} 增加 5 秒`}
            title="增加 5 秒"
          >
            +5s
          </button>
          <button
            type="button"
            className="skip-mini"
            onClick={() => onNow(field)}
            title="把当前播放位置填入该时间"
          >
            设为当前
          </button>
          <button
            type="button"
            className="skip-mini"
            onClick={() => onTest(field)}
            title="跳转到该时间测试"
          >
            试跳
          </button>
        </div>
      </div>
      {error && (
        <p className="skip-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface PlayerSource {
  /** `${siteId}:${itemKey}` */
  key: string;
  siteId: number;
  itemKey: string;
  siteName: string;
  sourceName: string;
}

function playerSourceKey(siteId: number, itemKey: string): string {
  return `${siteId}:${itemKey}`;
}

/** Merge an item's site + alt_sources into the in-player source pool; the active source moves first. */
function mergePlayerSources(prev: PlayerSource[], item: MediaItem): PlayerSource[] {
  const next = prev.map((s) => ({ ...s }));
  const activeKey = playerSourceKey(item.site_id, item.key);
  const upsert = (siteId: number, itemKey: string, siteName: string, sourceName: string) => {
    const key = playerSourceKey(siteId, itemKey);
    const idx = next.findIndex((s) => s.key === key);
    const entry: PlayerSource = {
      key,
      siteId,
      itemKey,
      siteName: siteName || (idx >= 0 ? next[idx].siteName : `站点 ${siteId}`),
      sourceName: sourceName || (idx >= 0 ? next[idx].sourceName : ''),
    };
    if (idx >= 0) next[idx] = entry;
    else next.push(entry);
  };
  upsert(item.site_id, item.key, item.site_name, item.source_name);
  for (const a of item.alt_sources ?? []) upsert(a.site_id, a.item_key, a.site_name ?? '', a.source_name ?? '');
  const ai = next.findIndex((s) => s.key === activeKey);
  if (ai > 0) {
    const [cur] = next.splice(ai, 1);
    next.unshift(cur);
  }
  return next;
}

function initialPlayerSources(req: VodPlayerRequest): PlayerSource[] {
  let pool: PlayerSource[] = [];
  const extra: SiteRef[] = req.altSources ?? [];
  const seed: MediaItem = { ...req.item, alt_sources: [...(req.item.alt_sources ?? []), ...extra] };
  pool = mergePlayerSources(pool, seed);
  if (req.detail) pool = mergePlayerSources(pool, req.detail.item);
  return pool;
}

/** Build the draft shown in the skip panel, expanding a legacy "N seconds before end" outro. */
function skipDraftFor(cfg: SkipConfig, duration: number): SkipDraft {
  const d = draftFromConfig(cfg);
  if (cfg.legacyOutroBeforeEnd && cfg.outroStart <= 0 && duration > 0) {
    d.outroStart = formatTimeInput(Math.max(0, duration - cfg.legacyOutroBeforeEnd));
  }
  return d;
}

// ---------------------------------------------------------------------------
// Shared hooks
// ---------------------------------------------------------------------------

function useFullscreen() {
  const [fs, setFs] = useState<boolean>(() => typeof document !== 'undefined' && Boolean(document.fullscreenElement));
  const fsRef = useRef(fs);
  fsRef.current = fs;

  // Keep the button/icon state in sync with the real native window state so
  // Esc / OS shortcuts / titlebar double-clicks never leave it stale.
  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;
    const sync = async () => {
      if (!isTauri) {
        setFs(Boolean(document.fullscreenElement));
        return;
      }
      try {
        const v = await getCurrentWindow().isFullscreen();
        if (!cancelled) setFs(Boolean(v));
      } catch {
        /* ignore */
      }
    };
    const onChange = () => setFs(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    if (isTauri) {
      void sync();
      try {
        getCurrentWindow()
          .onResized(() => void sync())
          .then((fn) => {
            if (cancelled) fn();
            else unlisten = fn;
          })
          .catch(() => {});
      } catch {
        /* ignore */
      }
    }
    return () => {
      cancelled = true;
      document.removeEventListener('fullscreenchange', onChange);
      try {
        unlisten?.();
      } catch {
        /* ignore */
      }
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (isTauri && fsRef.current) {
        try {
          getCurrentWindow()
            .setFullscreen(false)
            .catch(() => {});
        } catch {
          /* ignore */
        }
      }
    };
  }, []);

  const toggle = useCallback(async () => {
    if (isTauri) {
      const w = getCurrentWindow();
      let current = fsRef.current;
      try {
        current = await w.isFullscreen();
      } catch {
        /* fall back to local state */
      }
      const next = !current;
      try {
        await w.setFullscreen(next);
        let real = next;
        try {
          real = await w.isFullscreen();
        } catch {
          /* keep optimistic value */
        }
        fsRef.current = real;
        setFs(real);
        return;
      } catch {
        /* fall through to DOM fullscreen */
      }
    }
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* ignore */
    }
  }, []);

  return { fs, toggle };
}

function useChromeIdle(playing: boolean, hold: boolean) {
  const [visible, setVisible] = useState(true);
  const [idle, setIdle] = useState(false);
  const lastRef = useRef(Date.now());
  const holdRef = useRef(hold);
  holdRef.current = hold;
  const playingRef = useRef(playing);
  playingRef.current = playing;

  const bump = useCallback(() => {
    lastRef.current = Date.now();
    setVisible(true);
    setIdle(false);
  }, []);

  useEffect(() => {
    lastRef.current = Date.now();
  }, [hold]);

  useEffect(() => {
    const t = window.setInterval(() => {
      if (holdRef.current || !playingRef.current) {
        lastRef.current = Date.now();
        setVisible((v) => (v ? v : true));
        setIdle((i) => (i ? false : i));
        return;
      }
      if (Date.now() - lastRef.current > 3000) {
        setVisible((v) => (v ? false : v));
        setIdle((i) => (i ? i : true));
      }
    }, 300);
    return () => window.clearInterval(t);
  }, []);

  return { visible, idle, bump };
}

function useVolume(videoRef: RefObject<HTMLVideoElement | null>) {
  const initial = useMemo(readVolume, []);
  const [volume, setVolume] = useState(initial.volume);
  const [muted, setMuted] = useState(initial.muted);
  const latestRef = useRef<VolumeState>({ volume, muted });
  latestRef.current = { volume, muted };

  useEffect(() => {
    try {
      localStorage.setItem('sleetv:volume', JSON.stringify({ volume, muted }));
    } catch {
      /* ignore */
    }
    const v = videoRef.current;
    if (v) {
      v.volume = volume;
      v.muted = muted;
    }
  }, [volume, muted, videoRef]);

  const adjust = useCallback((delta: number) => {
    setVolume((prev) => {
      const next = clamp(Math.round((prev + delta) * 100) / 100, 0, 1);
      if (next > 0) setMuted(false);
      else setMuted(true);
      return next;
    });
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);

  return { volume, muted, setVolume, setMuted, adjust, toggleMute, latestRef };
}

// ---------------------------------------------------------------------------
// Scrubber (mouse/touch drag with time bubble)
// ---------------------------------------------------------------------------

interface ScrubberProps {
  currentTime: number;
  duration: number;
  buffered: number;
  onSeek: (sec: number) => void;
  onScrubStart: () => void;
  onScrubEnd: () => void;
  onActivity: () => void;
}

function Scrubber({ currentTime, duration, buffered, onSeek, onScrubStart, onScrubEnd, onActivity }: ScrubberProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const [dragFrac, setDragFrac] = useState<number | null>(null);
  const [hoverFrac, setHoverFrac] = useState<number | null>(null);
  const dragRef = useRef(false);

  const fracFromEvent = (clientX: number): number => {
    const el = barRef.current;
    if (!el) return 0;
    const r = el.getBoundingClientRect();
    if (r.width < 1) return 0;
    return clamp((clientX - r.left) / r.width, 0, 1);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || duration <= 0) return;
    e.preventDefault();
    dragRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const f = fracFromEvent(e.clientX);
    setDragFrac(f);
    setHoverFrac(f);
    onScrubStart();
    onActivity();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const f = fracFromEvent(e.clientX);
    setHoverFrac(f);
    if (dragRef.current) {
      setDragFrac(f);
      onActivity();
    }
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>, commit: boolean) => {
    if (!dragRef.current) return;
    dragRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    const f = dragFrac ?? fracFromEvent(e.clientX);
    setDragFrac(null);
    if (commit) onSeek(f * duration);
    onScrubEnd();
  };

  const playedFrac = dragFrac ?? (duration > 0 ? clamp(currentTime / duration, 0, 1) : 0);
  const bubbleFrac = dragFrac ?? hoverFrac ?? playedFrac;
  const bubbleTime = bubbleFrac * duration;

  return (
    <div
      ref={barRef}
      className={`scrubber${dragFrac !== null ? ' is-dragging' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endDrag(e, true)}
      onPointerCancel={(e) => endDrag(e, false)}
      onPointerLeave={() => {
        if (!dragRef.current) setHoverFrac(null);
      }}
      role="slider"
      aria-label="播放进度"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(currentTime)}
      aria-valuetext={`${formatTime(currentTime)} / ${formatTime(duration)}`}
    >
      <div className="scrubber-track">
        <div className="scrubber-buffered" style={{ width: `${clamp(buffered, 0, 1) * 100}%` }} />
        <div className="scrubber-played" style={{ width: `${playedFrac * 100}%` }} />
        <div className="scrubber-knob" style={{ left: `${playedFrac * 100}%` }} />
        <div className="scrubber-bubble" style={{ left: `${bubbleFrac * 100}%` }}>
          {formatTime(bubbleTime)}
        </div>
      </div>
    </div>
  );
}

interface VolumeControlProps {
  volume: number;
  muted: boolean;
  onToggleMute: () => void;
  onAdjust: (delta: number) => void;
  onSetVolume: (v: number) => void;
  onActivity: () => void;
}

function VolumeControl({ volume, muted, onToggleMute, onAdjust, onSetVolume, onActivity }: VolumeControlProps) {
  return (
    <div className="player-volume">
      <button type="button" className="player-btn sm" onClick={onToggleMute} aria-label={muted ? '取消静音' : '静音'} title={muted ? '取消静音 (M)' : '静音 (M)'}>
        {muted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
      <input
        className="vol-slider"
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={muted ? 0 : volume}
        aria-label="音量"
        onChange={(e) => {
          const v = clamp(Number(e.target.value), 0, 1);
          onSetVolume(v);
          onActivity();
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.stopPropagation();
            onAdjust(e.key === 'ArrowRight' ? 0.05 : -0.05);
          }
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// VOD player
// ---------------------------------------------------------------------------

function VodPlayer({ request }: { request: VodPlayerRequest }) {
  const { closePlayer, registerPlayerFlush, settings, track, toast, navigate } = useStore();
  const reqItem = request.item;

  const [detail, setDetail] = useState<Detail | null>(request.detail ?? null);
  const detailRef = useRef<Detail | null>(detail);
  detailRef.current = detail;
  const [detailLoading, setDetailLoading] = useState(!request.detail);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailReload, setDetailReload] = useState(0);

  const initialLine = Math.max(0, request.lineIndex);
  const initialEp = Math.max(0, request.episodeIndex);
  const [lineIdx, setLineIdx] = useState(initialLine);
  const [epIdx, setEpIdx] = useState(initialEp);

  const wantResumePrompt = settings.resume_prompt && !request.skipResumePrompt && request.startPosition > 3;
  const [resumePending, setResumePending] = useState(wantResumePrompt);
  const resumePendingRef = useRef(resumePending);
  resumePendingRef.current = resumePending;
  const startAtRef = useRef<number>(wantResumePrompt ? 0 : Math.max(0, request.startPosition));
  const pendingStartRef = useRef(0);

  const [resolved, setResolved] = useState<PlayResolveResult | null>(null);
  const resolvedRef = useRef<PlayResolveResult | null>(null);
  resolvedRef.current = resolved;
  const [resolving, setResolving] = useState(false);
  const [errorState, setErrorState] = useState<PlayerError | null>(null);
  const errorRef = useRef(errorState);
  errorRef.current = errorState;
  const [retryKey, setRetryKey] = useState(0);

  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const [currentTime, setCurrentTime] = useState(0);
  const timeRef = useRef(0);
  const [duration, setDuration] = useState(0);
  const durRef = useRef(0);
  const [buffered, setBuffered] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [rate, setRate] = useState<number>(() => readTitleRate(reqItem));
  const rateRef = useRef(rate);
  rateRef.current = rate;
  const [ended, setEnded] = useState(false);
  const endedRef = useRef(ended);
  endedRef.current = ended;
  const [nextCount, setNextCount] = useState<number | null>(null);
  const nextCountRef = useRef<number | null>(nextCount);
  nextCountRef.current = nextCount;

  const [panelOpen, setPanelOpen] = useState(false);
  const panelOpenRef = useRef(panelOpen);
  panelOpenRef.current = panelOpen;
  const [panelTab, setPanelTab] = useState<PanelTab>('episodes');
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const speedMenuOpenRef = useRef(speedMenuOpen);
  speedMenuOpenRef.current = speedMenuOpen;
  const [skipCfg, setSkipCfg] = useState<SkipConfig>(() => readSkipConfig(reqItem));
  const skipCfgRef = useRef(skipCfg);
  skipCfgRef.current = skipCfg;
  const [skipDraft, setSkipDraft] = useState<SkipDraft>(() => skipDraftFor(readSkipConfig(reqItem), 0));
  const [skipErrors, setSkipErrors] = useState<SkipErrors>({});
  const [skipHasOverride, setSkipHasOverride] = useState<boolean>(() => hasSkipOverride(reqItem));
  const skippedIntroRef = useRef(false);
  const skippedOutroRef = useRef(false);
  const [introPrompt, setIntroPrompt] = useState(false);
  const [outroPrompt, setOutroPrompt] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const helpOpenRef = useRef(helpOpen);
  helpOpenRef.current = helpOpen;
  const [sources, setSources] = useState<PlayerSource[]>(() => initialPlayerSources(request));
  const [sourceSwitchingKey, setSourceSwitchingKey] = useState<string | null>(null);
  const sourceSwitchingRef = useRef(false);
  const switchRidRef = useRef<string | null>(null);
  const [extOpen, setExtOpen] = useState(false);
  const extOpenRef = useRef(extOpen);
  extOpenRef.current = extOpen;

  const videoRef = useRef<HTMLVideoElement>(null);
  const sessionIdRef = useRef<string | null>(null);
  const keepSessionRef = useRef(false);
  const seqRef = useRef(0);
  const reportedRef = useRef(false);

  // Keep refs for the latest indices for async save callbacks.
  const lines = detail?.lines ?? [];
  const safeLine = lines.length ? clamp(lineIdx, 0, lines.length - 1) : 0;
  const episodes = lines[safeLine]?.episodes ?? [];
  const safeEp = episodes.length ? clamp(epIdx, 0, episodes.length - 1) : 0;
  const lineIdxRef = useRef(safeLine);
  lineIdxRef.current = safeLine;
  const epIdxRef = useRef(safeEp);
  epIdxRef.current = safeEp;

  const item = detail?.item ?? reqItem;
  const itemRef = useRef(item);
  itemRef.current = item;
  const itemIdentity = titleIdentity(item);
  const line = lines[safeLine] ?? null;
  const episode = episodes[safeEp] ?? null;

  const mock = !isTauri || (resolved !== null && resolved.kind === 'mock');
  const { fs, toggle: toggleFullscreen } = useFullscreen();
  const volumeCtl = useVolume(videoRef);
  const { volume, muted } = volumeCtl;

  const resolvedSkip: ResolvedSkip = useMemo(() => resolveSkip(skipCfg, duration), [skipCfg, duration]);
  const resolvedSkipRef = useRef(resolvedSkip);
  resolvedSkipRef.current = resolvedSkip;

  const resetSkipGuards = useCallback(() => {
    skippedIntroRef.current = false;
    skippedOutroRef.current = false;
    setIntroPrompt(false);
    setOutroPrompt(false);
  }, []);

  // Load the per-title skip configuration when the title changes (cross-source, title+year).
  useEffect(() => {
    const cfg = readSkipConfig(itemRef.current);
    setSkipCfg(cfg);
    setSkipHasOverride(hasSkipOverride(itemRef.current));
    setSkipDraft(skipDraftFor(cfg, durRef.current));
    setSkipErrors({});
    resetSkipGuards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemIdentity]);

  // Every new episode / line / source starts a fresh skip cycle (dedupe guards reset).
  useEffect(() => {
    resetSkipGuards();
  }, [itemIdentity, safeLine, safeEp, resetSkipGuards]);

  // Merge alt sources into the in-player 来源 pool whenever detail changes.
  useEffect(() => {
    if (!detail) return;
    setSources((prev) => mergePlayerSources(prev, detail.item));
  }, [detail]);

  // ----- detail loading -----
  useEffect(() => {
    if (request.detail && detailReload === 0) {
      setDetailLoading(false);
      return;
    }
    let cancelled = false;
    const rid = `player-detail-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    setDetailLoading(true);
    setDetailError(null);
    call<Detail>('vod_detail', {
      siteId: reqItem.site_id,
      itemKey: reqItem.key,
      requestId: rid,
      priority: 0,
    })
      .then((d) => {
        if (cancelled) return;
        setDetail(d);
        setDetailLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setDetailError(errorMessage(e));
        setDetailLoading(false);
      });
    return () => {
      cancelled = true;
      call('vod_detail_cancel', { requestId: rid }).catch(() => {});
    };
  }, [reqItem.site_id, reqItem.key, request.detail, detailReload]);

  // ----- helpers -----
  const closeSession = useCallback(() => {
    const sid = sessionIdRef.current;
    sessionIdRef.current = null;
    if (sid && !keepSessionRef.current) {
      call('proxy_session_close', { sessionId: sid }).catch(() => {});
    }
  }, []);

  const saveProgressNow = useCallback(async () => {
    const it = itemRef.current;
    const r = resolvedRef.current;
    if (!it || !r || !it.site_key || !it.key) return;
    const pos = timeRef.current;
    const dur = durRef.current > 0 ? durRef.current : 0;
    if (!(pos > 0.5) || !Number.isFinite(pos)) return;
    const d = detailRef.current;
    const li = lineIdxRef.current;
    const ei = epIdxRef.current;
    const ln = d?.lines[li];
    try {
      await call('play_progress_save', {
        item: it,
        lineIndex: li,
        lineName: ln?.name ?? undefined,
        episodeIndex: ei,
        episodeName: ln?.episodes[ei]?.name ?? undefined,
        url: r.url,
        positionSec: pos,
        durationSec: dur,
        source: 'builtin',
      });
    } catch {
      /* progress saving is best effort */
    }
  }, []);

  const reportError = useCallback(
    (code: number, reason: string) => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      const it = itemRef.current;
      call('play_report_error', {
        siteKey: it?.site_key || reqItem.site_key,
        errorCode: code,
        reasonType: reason.slice(0, 32),
        lineIndex: lineIdxRef.current,
      }).catch(() => {});
      // A failed resolve or media error may mean the short-lived play URL or the
      // cached line list is stale: drop both so the next attempt re-fetches from
      // the source instead of retrying the same dead URL.
      const useFallbackSite = Boolean(it && it.site_id && it.site_id !== reqItem.site_id);
      const targetSiteId = useFallbackSite ? it!.site_id : reqItem.site_id;
      const targetKey = useFallbackSite ? it!.key : reqItem.key;
      call('play_cache_invalidate', {
        siteId: targetSiteId,
        itemKey: targetKey,
        lineIndex: lineIdxRef.current,
        episodeIndex: epIdxRef.current,
        invalidateLine: true,
      }).catch(() => {});
    },
    [reqItem.site_key, reqItem.site_id, reqItem.key],
  );

  // Register the flush hook (called when the window is asked to close).
  useEffect(() => {
    registerPlayerFlush(async () => {
      await saveProgressNow();
      const sid = sessionIdRef.current;
      sessionIdRef.current = null;
      if (sid && !keepSessionRef.current) {
        try {
          await call('proxy_session_close', { sessionId: sid });
        } catch {
          /* ignore */
        }
      }
    });
    return () => registerPlayerFlush(null);
  }, [registerPlayerFlush, saveProgressNow]);

  // On unmount: save progress and release the proxy session unless handed off externally.
  useEffect(() => {
    return () => {
      void saveProgressNow();
      const sid = sessionIdRef.current;
      sessionIdRef.current = null;
      if (sid && !keepSessionRef.current) {
        call('proxy_session_close', { sessionId: sid }).catch(() => {});
      }
      const switchRid = switchRidRef.current;
      switchRidRef.current = null;
      if (switchRid) call('vod_detail_cancel', { requestId: switchRid }).catch(() => {});
    };
  }, [saveProgressNow]);

  // ----- resolve stream -----
  const emptyDetail = Boolean(detail) && (lines.length === 0 || episodes.length === 0);

  useEffect(() => {
    if (resumePending) return;
    if (!detail) return;
    const ep = detail.lines[safeLine]?.episodes[safeEp];
    if (!ep) {
      setResolving(false);
      setBuffering(false);
      return;
    }
    // Remember the source + line of this title so the next visit resumes here.
    patchTitleMemory(detail.item, {
      source: sourceMemoryOf(detail.item),
      lineIndex: safeLine,
      lineName: detail.lines[safeLine]?.name,
    });
    const seq = ++seqRef.current;
    closeSession();
    setResolved(null);
    resolvedRef.current = null;
    setErrorState(null);
    setResolving(true);
    setBuffering(true);
    setPlaying(false);
    setEnded(false);
    setNextCount(null);
    setCurrentTime(0);
    setDuration(0);
    setBuffered(0);
    timeRef.current = 0;
    durRef.current = 0;
    reportedRef.current = false;

    (async () => {
      try {
        // A detail resolved via title fallback (e.g. DouDou `msearch:` cards) belongs to
        // another site: resolve playback against the site/key that actually produced the
        // play lines, not the card-only site the user clicked.
        const fbItem = detail.item;
        const useFallbackSite = Boolean(fbItem && fbItem.site_id && fbItem.site_id !== reqItem.site_id);
        const res = await call<PlayResolveResult>('play_resolve', {
          siteId: useFallbackSite ? fbItem.site_id : reqItem.site_id,
          itemKey: useFallbackSite ? fbItem.key : reqItem.key,
          lineIndex: safeLine,
          episodeIndex: safeEp,
          requestId: `play-${seq}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          priority: 0,
        });
        if (seq !== seqRef.current) {
          if (res.session_id) call('proxy_session_close', { sessionId: res.session_id }).catch(() => {});
          return;
        }
        sessionIdRef.current = res.session_id ?? null;
        setResolving(false);
        if (res.line_index !== safeLine || res.episode_index !== safeEp) {
          setLineIdx(res.line_index);
          setEpIdx(res.episode_index);
        }
        pendingStartRef.current = startAtRef.current;
        startAtRef.current = 0;
        if (res.kind === 'unsupported' || res.kind === 'flv') {
          setResolved(res);
          setBuffering(false);
          reportError(3002, 'unsupported');
          setErrorState({
            kind: 'unsupported',
            code: 3002,
            message:
              res.kind === 'flv'
                ? '该线路为 FLV 格式的流媒体，内置播放器暂不支持，请使用外部播放器播放或切换其他线路。'
                : '该线路的播放地址格式暂不支持内置播放，可以尝试使用外部播放器或切换其他线路。',
          });
          return;
        }
        setResolved(res);
      } catch (e) {
        if (seq !== seqRef.current) return;
        setResolving(false);
        setBuffering(false);
        const code = errorCode(e);
        const msg = errorMessage(e);
        reportError(code, reasonTypeForCode(code));
        setErrorState({ kind: 'resolve', code, message: msg });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, safeLine, safeEp, resumePending, retryKey]);

  // Retry from an empty/unsupported line: if indices are out of range, clamp handled above.
  useEffect(() => {
    if (!detail || resumePending) return;
    if (!detail.lines.length || !detail.lines[safeLine]?.episodes[safeEp]) {
      if (!errorRef.current && !resolving) {
        setErrorState({ kind: 'empty', code: 3002, message: '该影片没有可播放的线路或剧集。' });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detail, safeLine, safeEp, resumePending]);

  // ----- media failure handlers -----
  const handleMediaFailureRef = useRef<(code: number, message: string) => void>(() => {});
  handleMediaFailureRef.current = (code: number, message: string) => {
    setBuffering(false);
    setPlaying(false);
    reportError(code, reasonTypeForCode(code));
    setErrorState({ kind: 'playback', code, message });
  };

  // HLS / MP4 attachment
  useEffect(() => {
    if (!resolved || mock) return;
    if (resolved.kind === 'unsupported' || resolved.kind === 'flv') return;
    const video = videoRef.current;
    if (!video) return;
    const srcUrl = resolved.proxy_url || resolved.url;
    let hls: Hls | null = null;
    let destroyed = false;
    video.volume = volumeCtl.latestRef.current.volume;
    video.muted = volumeCtl.latestRef.current.muted;
    video.playbackRate = rateRef.current;

    if (resolved.kind === 'hls') {
      if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true, lowLatencyMode: false, backBufferLength: 60 });
        hls.loadSource(srcUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (!data.fatal || destroyed) return;
          const isNet = data.type === Hls.ErrorTypes.NETWORK_ERROR;
          handleMediaFailureRef.current(
            isNet ? 2004 : 3003,
            `HLS 播放失败：${String(data.details || data.type)}`,
          );
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = srcUrl;
      } else {
        handleMediaFailureRef.current(3002, '当前环境不支持 HLS 播放，请使用外部播放器。');
      }
    } else {
      video.src = srcUrl;
    }

    return () => {
      destroyed = true;
      if (hls) {
        try {
          hls.destroy();
        } catch {
          /* ignore */
        }
      }
      try {
        video.pause();
      } catch {
        /* ignore */
      }
      video.removeAttribute('src');
      try {
        video.load();
      } catch {
        /* ignore */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolved, mock]);

  // ----- mock playback clock -----
  const handleEndedRef = useRef<() => void>(() => {});
  useEffect(() => {
    if (!resolved || !mock) return;
    if (resolved.kind === 'unsupported' || resolved.kind === 'flv') return;
    const dur = MOCK_VOD_DURATION;
    const start = clamp(pendingStartRef.current, 0, dur - 5);
    pendingStartRef.current = 0;
    durRef.current = dur;
    timeRef.current = start;
    setDuration(dur);
    setCurrentTime(start);
    setBuffered(clamp((start + 180) / dur, 0, 1));
    setBuffering(false);
    setResolving(false);
    setEnded(false);
    playingRef.current = true;
    setPlaying(true);

    const tick = window.setInterval(() => {
      if (errorRef.current) return;
      if (!playingRef.current) return;
      const cur = timeRef.current + 0.25 * rateRef.current;
      const t = Math.min(dur, cur);
      timeRef.current = t;
      setCurrentTime(t);
      setBuffered((b) => Math.max(b, Math.min(1, (t + 180) / dur)));
      if (t >= dur) {
        playingRef.current = false;
        setPlaying(false);
        handleEndedRef.current();
      }
    }, 250);
    return () => window.clearInterval(tick);
  }, [resolved, mock]);

  // Periodic progress save (throttled).
  useEffect(() => {
    const t = window.setInterval(() => {
      if (playingRef.current && timeRef.current > 0.5) void saveProgressNow();
    }, 2500);
    return () => window.clearInterval(t);
  }, [saveProgressNow]);

  // Keep volume/rate applied when they change (mock has no video).
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = volume;
    v.muted = muted;
  }, [volume, muted, resolved]);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    try {
      v.playbackRate = rate;
    } catch {
      /* ignore */
    }
  }, [rate, resolved]);

  // ----- actions -----
  const clearNext = () => setNextCount(null);

  const replay = useCallback(() => {
    setEnded(false);
    setNextCount(null);
    playingRef.current = true;
    timeRef.current = 0;
    setCurrentTime(0);
    setPlaying(true);
    if (mock) return;
    const v = videoRef.current;
    if (v) {
      try {
        v.currentTime = 0;
      } catch {
        /* ignore */
      }
      v.play().catch(() => {});
    }
  }, [mock]);

  const togglePlay = useCallback(() => {
    if (errorRef.current || resumePendingRef.current) return;
    if (ended) {
      replay();
      return;
    }
    if (mock) {
      const next = !playingRef.current;
      playingRef.current = next;
      setPlaying(next);
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [ended, mock, replay]);

  const seekTo = useCallback(
    (sec: number, commitSave = true) => {
      const d = durRef.current;
      if (!(d > 0)) return;
      const t = clamp(sec, 0, Math.max(0, d - 0.1));
      timeRef.current = t;
      setCurrentTime(t);
      if (mock) {
        // clock pick-up from timeRef
      } else {
        const v = videoRef.current;
        if (v) {
          try {
            v.currentTime = t;
          } catch {
            /* ignore */
          }
        }
      }
      if (ended && t < d - 1) {
        setEnded(false);
        setNextCount(null);
      }
      if (commitSave) {
        window.setTimeout(() => {
          void saveProgressNow();
        }, 150);
      }
    },
    [ended, mock, saveProgressNow],
  );

  const seekBy = useCallback(
    (delta: number) => {
      const d = durRef.current;
      if (!(d > 0)) return;
      seekTo(timeRef.current + delta);
    },
    [seekTo],
  );

  const goNext = useCallback(() => {
    const nextEp = epIdxRef.current + 1;
    const eps = detailRef.current?.lines[lineIdxRef.current]?.episodes ?? [];
    if (nextEp >= eps.length) return;
    setNextCount(null);
    setEnded(false);
    startAtRef.current = 0;
    resetSkipGuards();
    setEpIdx(nextEp);
  }, [resetSkipGuards]);

  const goPrev = useCallback(() => {
    const prevEp = epIdxRef.current - 1;
    if (prevEp < 0) return;
    setNextCount(null);
    setEnded(false);
    startAtRef.current = 0;
    resetSkipGuards();
    setEpIdx(prevEp);
  }, [resetSkipGuards]);

  const hasNext = safeEp + 1 < episodes.length;
  const hasPrev = safeEp > 0;

  // ----- skip V2: separate intro / outro ranges & modes -----

  const doSkipIntro = useCallback(
    (end: number) => {
      if (skippedIntroRef.current) return;
      skippedIntroRef.current = true;
      setIntroPrompt(false);
      seekTo(end);
      toast('已跳过片头', 'info');
    },
    [seekTo, toast],
  );

  const dismissIntro = useCallback(() => {
    // Handled by the user: don't ask again for this episode.
    skippedIntroRef.current = true;
    setIntroPrompt(false);
  }, []);

  const finishEpisode = useCallback(() => {
    const d = durRef.current;
    if (!(d > 0)) return;
    if (mock) {
      timeRef.current = d;
      setCurrentTime(d);
      playingRef.current = false;
      setPlaying(false);
      handleEndedRef.current();
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    try {
      v.currentTime = d;
    } catch {
      /* ignore */
    }
    v.play().catch(() => {});
    window.setTimeout(() => {
      const el = videoRef.current;
      if (!endedRef.current && el && (el.ended || el.currentTime >= d - 0.25)) {
        handleEndedRef.current();
      }
    }, 450);
  }, [mock]);

  const doSkipOutro = useCallback(() => {
    if (skippedOutroRef.current) return;
    skippedOutroRef.current = true;
    setOutroPrompt(false);
    const eps = detailRef.current?.lines[lineIdxRef.current]?.episodes ?? [];
    if (epIdxRef.current + 1 < eps.length) {
      toast('已跳过片尾，播放下一集', 'info');
      goNext();
    } else {
      toast('已跳过片尾', 'info');
      finishEpisode();
    }
  }, [finishEpisode, goNext, toast]);

  const dismissOutro = useCallback(() => {
    // Handled by the user: don't ask again for this episode.
    skippedOutroRef.current = true;
    setOutroPrompt(false);
  }, []);

  // Intro/outro skip watcher: driven by playback time updates (mock clock and real timeupdate).
  // Auto skipping fires at most once per episode thanks to the handled flags reset on episode change.
  useEffect(() => {
    if (!playing || resumePending || errorState || ended) return;
    const sk = resolvedSkipRef.current;
    const t = timeRef.current;
    const dur = durRef.current;

    if (sk.hasIntro && sk.introMode !== 'off') {
      const inIntro = t >= sk.introStart && t < sk.introEnd;
      if (inIntro) {
        if (sk.introMode === 'auto') {
          doSkipIntro(sk.introEnd);
        } else if (!skippedIntroRef.current && !introPrompt) {
          setIntroPrompt(true);
        }
      } else if (introPrompt) {
        setIntroPrompt(false);
      }
    } else if (introPrompt) {
      setIntroPrompt(false);
    }

    if (sk.hasOutro && sk.outroMode !== 'off' && dur > 0) {
      const boundary = outroBoundary(sk, dur);
      const inOutro = boundary > sk.outroStart && t >= sk.outroStart && t < boundary - 0.05;
      if (inOutro) {
        if (sk.outroMode === 'auto') {
          doSkipOutro();
        } else if (!skippedOutroRef.current && !outroPrompt) {
          setOutroPrompt(true);
        }
      } else if (outroPrompt) {
        setOutroPrompt(false);
      }
    } else if (outroPrompt) {
      setOutroPrompt(false);
    }
  }, [
    currentTime,
    playing,
    resumePending,
    errorState,
    ended,
    introPrompt,
    outroPrompt,
    doSkipIntro,
    doSkipOutro,
  ]);

  const handleEnded = useCallback(() => {
    setPlaying(false);
    setBuffering(false);
    setEnded(true);
    setIntroPrompt(false);
    setOutroPrompt(false);
    void saveProgressNow();
    const eps = detailRef.current?.lines[lineIdxRef.current]?.episodes ?? [];
    if (settings.autoplay && epIdxRef.current + 1 < eps.length) {
      setNextCount(NEXT_COUNTDOWN);
    } else {
      setNextCount(null);
    }
  }, [settings.autoplay, saveProgressNow]);
  handleEndedRef.current = handleEnded;

  // Autoplay countdown.
  useEffect(() => {
    if (!ended || nextCount == null) return;
    if (nextCount <= 0) {
      if (hasNext) goNext();
      else setNextCount(null);
      return;
    }
    const t = window.setTimeout(() => setNextCount((c) => (c == null ? null : c - 1)), 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended, nextCount]);

  const switchLine = (i: number) => {
    if (i === safeLine) return;
    const d = detailRef.current;
    const curEp = epIdxRef.current;
    const nextLen = d?.lines[i]?.episodes.length ?? 0;
    void saveProgressNow();
    startAtRef.current = 0;
    resetSkipGuards();
    if (d) {
      patchTitleMemory(d.item, {
        source: sourceMemoryOf(d.item),
        lineIndex: i,
        lineName: d.lines[i]?.name,
      });
    }
    setLineIdx(i);
    setEpIdx(nextLen > 0 ? Math.min(curEp, nextLen - 1) : 0);
  };

  const switchEpisode = (i: number) => {
    if (i === safeEp) return;
    void saveProgressNow();
    startAtRef.current = 0;
    resetSkipGuards();
    setEpIdx(i);
  };

  // ----- skip settings form (draft + validation) -----

  const saveSkipDraft = () => {
    const dur = durRef.current || duration;
    const res = validateSkipDraft(skipDraft, dur);
    setSkipErrors(res.errors);
    if (!res.config) {
      toast('跳过设置未保存：请检查时间输入', 'error');
      return;
    }
    writeSkipConfig(itemRef.current, res.config);
    setSkipCfg(res.config);
    setSkipDraft(skipDraftFor(res.config, dur));
    setSkipHasOverride(true);
    resetSkipGuards();
    toast('已保存跳过设置', 'success');
  };

  const restoreDefaultSkip = () => {
    clearSkipConfig(itemRef.current);
    const def = defaultSkipConfig(readPlayerPrefs());
    setSkipCfg(def);
    setSkipDraft(skipDraftFor(def, durRef.current));
    setSkipErrors({});
    setSkipHasOverride(false);
    resetSkipGuards();
    toast('已恢复全局默认跳过设置', 'info');
  };

  const setDraftField = (field: SkipField, value: string) => {
    setSkipDraft((d) => ({ ...d, [field]: value }));
    setSkipErrors((e) => {
      if (!e[field]) return e;
      const next = { ...e };
      delete next[field];
      return next;
    });
  };

  const stepDraftField = (field: SkipField, delta: number) => {
    const cur = parseTimeInput(skipDraft[field]);
    const base = cur === null ? 0 : cur;
    const next = Math.max(0, Math.round(base + delta));
    setDraftField(field, formatTimeInput(next));
  };

  const setDraftFieldNow = (field: SkipField) => {
    const t = Math.round(timeRef.current);
    setDraftField(field, formatTimeInput(t > 0 ? t : 0));
  };

  const testDraftJump = (field: SkipField) => {
    const v = parseTimeInput(skipDraft[field]);
    if (v === null) {
      setSkipErrors((e) => ({ ...e, [field]: '格式应为 HH:MM:SS 或 MM:SS' }));
      return;
    }
    const d = durRef.current;
    if (!(d > 0)) {
      toast('视频时长尚未就绪，暂时无法试跳', 'info');
      return;
    }
    if (v > d + 0.5) {
      setSkipErrors((e) => ({ ...e, [field]: `不能超过当前视频时长（${formatClock(d)}）` }));
      return;
    }
    seekTo(v);
    bump();
    toast(`已跳转到 ${formatTime(v)}`, 'info');
  };

  // When the skip tab is opened, load the draft from the saved config.
  useEffect(() => {
    if (panelOpen && panelTab === 'skip') {
      setSkipDraft(skipDraftFor(skipCfgRef.current, durRef.current));
      setSkipErrors({});
    }
  }, [panelOpen, panelTab]);

  const decideResume = (resume: boolean) => {
    if (resumePendingRef.current === false) return;
    startAtRef.current = resume ? Math.max(0, request.startPosition) : 0;
    setResumePending(false);
  };

  const retry = () => {
    if (detailError) {
      setDetailReload((k) => k + 1);
      return;
    }
    setRetryKey((k) => k + 1);
  };

  const handleClose = useCallback(() => {
    void saveProgressNow();
    closePlayer();
  }, [saveProgressNow, closePlayer]);

  const openExternal = () => {
    if (!detail || !episode) return;
    setExtOpen(true);
  };

  const holdChrome =
    !playing ||
    Boolean(errorState) ||
    ended ||
    resumePending ||
    panelOpen ||
    resolving ||
    extOpen ||
    buffering ||
    speedMenuOpen ||
    helpOpen;
  const { visible: chromeVisible, idle, bump } = useChromeIdle(playing, holdChrome);

  const openPanel = (tab: PanelTab) => {
    setSpeedMenuOpen(false);
    setHelpOpen(false);
    setPanelTab(tab);
    setPanelOpen(true);
    bump();
  };

  // Change playback speed: applies immediately, remembered for this title (kept across sources/lines/next ep).
  const setRateWithFeedback = (s: number) => {
    const v = videoRef.current;
    if (v && !mock) {
      try {
        v.playbackRate = s;
      } catch {
        /* ignore */
      }
      if (Math.abs(v.playbackRate - s) > 0.02) {
        setSpeedMenuOpen(false);
        toast(`当前视频不支持 ${formatRate(s)} 倍速，已保持 ${formatRate(rateRef.current)}`, 'info');
        return;
      }
    }
    setRate(s);
    saveTitleRate(itemRef.current, s);
    setSpeedMenuOpen(false);
    bump();
    toast(`播放速度 ${formatRate(s)}${s === 1 ? '（正常）' : ''}`, 'info');
  };

  // Switch to another source without leaving the player: progress is preserved,
  // and a failed switch keeps the current playback untouched.
  const switchSource = async (src: PlayerSource) => {
    const curDetail = detailRef.current;
    if (!curDetail) return;
    if (src.key === playerSourceKey(curDetail.item.site_id, curDetail.item.key)) return;
    if (sourceSwitchingRef.current) return;
    sourceSwitchingRef.current = true;
    setSourceSwitchingKey(src.key);
    bump();
    void saveProgressNow();
    const pos = timeRef.current;
    const prevLineName = curDetail.lines[lineIdxRef.current]?.name ?? '';
    const prevLineIdx = lineIdxRef.current;
    const prevEpIdx = epIdxRef.current;
    const rid = `player-switch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    switchRidRef.current = rid;
    try {
      const d2 = await call<Detail>('vod_detail', {
        siteId: src.siteId,
        itemKey: src.itemKey,
        requestId: rid,
        priority: 0,
      });
      let li = 0;
      if (d2.lines.length > 0) {
        const byName = prevLineName ? d2.lines.findIndex((l) => l.name === prevLineName) : -1;
        li = byName >= 0 ? byName : Math.min(prevLineIdx, d2.lines.length - 1);
      }
      const eps = d2.lines[li]?.episodes.length ?? 0;
      const ei = eps > 0 ? Math.min(prevEpIdx, eps - 1) : 0;
      startAtRef.current = pos > 0 ? pos : 0;
      resetSkipGuards();
      setDetail(d2);
      setSources((prev) => mergePlayerSources(prev, d2.item));
      setDetailError(null);
      setDetailLoading(false);
      setLineIdx(li);
      setEpIdx(ei);
      patchTitleMemory(d2.item, {
        source: sourceMemoryOf(d2.item),
        lineIndex: li,
        lineName: d2.lines[li]?.name,
      });
      saveTitleRate(d2.item, rateRef.current);
      toast(`已切换到来源：${d2.item.site_name || d2.item.site_key}`, 'success');
    } catch (e) {
      toast(`切换来源失败：${errorMessage(e)}，已保留当前播放`, 'error');
    } finally {
      if (switchRidRef.current === rid) switchRidRef.current = null;
      sourceSwitchingRef.current = false;
      setSourceSwitchingKey(null);
    }
  };

  // ----- keyboard shortcuts -----
  const actionsRef = useRef({
    togglePlay,
    seekBy,
    adjustVolume: volumeCtl.adjust,
    toggleMute: volumeCtl.toggleMute,
    toggleFullscreen,
    handleClose,
    goNext,
    goPrev,
    bump,
    openPanel,
  });
  actionsRef.current = {
    togglePlay,
    seekBy,
    adjustVolume: volumeCtl.adjust,
    toggleMute: volumeCtl.toggleMute,
    toggleFullscreen,
    handleClose,
    goNext,
    goPrev,
    bump,
    openPanel,
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (extOpenRef.current) return;
      const a = actionsRef.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (helpOpenRef.current) {
          setHelpOpen(false);
          return;
        }
        if (speedMenuOpenRef.current) {
          setSpeedMenuOpen(false);
          return;
        }
        if (panelOpenRef.current) {
          setPanelOpen(false);
          return;
        }
        a.handleClose();
        return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setPanelOpen(false);
        setSpeedMenuOpen(false);
        setHelpOpen((v) => !v);
        return;
      }
      if (helpOpenRef.current) return;
      if (panelOpenRef.current || resumePendingRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      switch (e.key) {
        case ' ':
        case 'k':
        case 'K':
          e.preventDefault();
          a.bump();
          a.togglePlay();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          a.bump();
          a.seekBy(e.shiftKey ? -30 : -10);
          break;
        case 'ArrowRight':
          e.preventDefault();
          a.bump();
          a.seekBy(e.shiftKey ? 30 : 10);
          break;
        case 'ArrowUp':
          e.preventDefault();
          a.bump();
          a.adjustVolume(0.05);
          break;
        case 'ArrowDown':
          e.preventDefault();
          a.bump();
          a.adjustVolume(-0.05);
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          a.toggleFullscreen();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          a.toggleMute();
          break;
        case 'n':
        case 'N':
        case 'PageDown':
          e.preventDefault();
          a.goNext();
          break;
        case 'p':
        case 'P':
        case 'PageUp':
          e.preventDefault();
          a.goPrev();
          break;
        case 'l':
        case 'L':
          e.preventDefault();
          a.openPanel('lines');
          break;
        case 'e':
        case 'E':
          e.preventDefault();
          a.openPanel('episodes');
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Close the speed menu when clicking outside of it.
  useEffect(() => {
    if (!speedMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && el.closest('.speed-menu-wrap')) return;
      setSpeedMenuOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [speedMenuOpen]);

  // Media element event handlers.
  const onLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    const d = Number.isFinite(v.duration) ? v.duration : 0;
    durRef.current = d;
    setDuration(d);
    v.playbackRate = rateRef.current;
    v.volume = volumeCtl.latestRef.current.volume;
    v.muted = volumeCtl.latestRef.current.muted;
    const st = pendingStartRef.current;
    pendingStartRef.current = 0;
    if (st > 0 && st < d - 2) {
      try {
        v.currentTime = st;
      } catch {
        /* ignore */
      }
      timeRef.current = st;
      setCurrentTime(st);
    }
    v.play().catch(() => {
      setPlaying(false);
    });
  };
  const onDurationChange = () => {
    const v = videoRef.current;
    if (!v) return;
    if (Number.isFinite(v.duration) && v.duration > 0) {
      durRef.current = v.duration;
      setDuration(v.duration);
    }
  };
  const onTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    timeRef.current = v.currentTime;
    setCurrentTime(v.currentTime);
  };
  const onProgressEvt = () => {
    const v = videoRef.current;
    if (!v) return;
    const d = durRef.current;
    if (!(d > 0) || v.buffered.length === 0) return;
    try {
      const end = v.buffered.end(v.buffered.length - 1);
      setBuffered(clamp(end / d, 0, 1));
    } catch {
      /* ignore */
    }
  };
  const onPlayEvt = () => {
    playingRef.current = true;
    setPlaying(true);
    setBuffering(false);
    setEnded(false);
    bump();
  };
  const onPauseEvt = () => {
    playingRef.current = false;
    setPlaying(false);
    if (!ended) void saveProgressNow();
  };
  const onEndedEvt = () => handleEndedRef.current();
  const onVideoError = () => {
    const v = videoRef.current;
    if (resolvedRef.current?.kind === 'unsupported') return;
    const code = v?.error?.code === 4 ? 3002 : 2004;
    handleMediaFailureRef.current(code, '视频播放出错，可能是资源地址失效或网络中断。');
  };

  // ----- render helpers -----
  const title = item.title || '正在播放';
  const episodeDisplay = episode ? episodeDisplayName(episode.name, safeEp) : '';
  const subtitleParts = [line?.name, episodeDisplay].filter(Boolean).join(' · ');
  const episodeTitle = episodeDisplay;
  const timeDisplay = currentTime;

  const overlay = (() => {
    if (errorState) {
      const isUnsupported = errorState.kind === 'unsupported';
      return (
        <div className="player-overlay" role="alertdialog" aria-label="播放出错">
          <div className="player-overlay-icon error">
            {isUnsupported ? <Clapperboard size={32} /> : <TriangleAlert size={32} />}
          </div>
          <h2>{isUnsupported ? '无法使用内置播放' : '播放失败'}</h2>
          <p>{errorState.message}</p>
          <div className="player-overlay-actions">
            {!isUnsupported && /扫码|网盘|登录/.test(errorState.message) && (
              <button
                type="button"
                className="player-btn text is-on"
                onClick={() => {
                  handleClose();
                  navigate({ name: 'pan' });
                }}
              >
                <Cloud size={16} />
                网盘扫码登录
              </button>
            )}
            {!isUnsupported && (
              <button type="button" className="player-btn text is-on" onClick={retry}>
                <RefreshCw size={16} />
                重试
              </button>
            )}
            <button type="button" className="player-btn text" onClick={openExternal}>
              <AppWindow size={16} />
              外部播放
            </button>
            {(lines.length > 1 || sources.length > 1) && (
              <button type="button" className="player-btn text" onClick={() => openPanel('lines')}>
                <Layers size={16} />
                {sources.length > 1 ? '切换来源 / 线路' : '切换线路'}
              </button>
            )}
            <button type="button" className="player-btn text" onClick={handleClose}>
              返回
            </button>
          </div>
        </div>
      );
    }
    if (emptyDetail || (detail && !episode && !resolving)) {
      return (
        <div className="player-overlay" role="alertdialog" aria-label="暂无可播放线路">
          <div className="player-overlay-icon">
            <Clapperboard size={32} />
          </div>
          <h2>暂无可播放内容</h2>
          <p>该影片没有返回可播放的线路或剧集，可以稍后重试或切换其他来源。</p>
          <div className="player-overlay-actions">
            <button type="button" className="player-btn text is-on" onClick={() => setDetailReload((k) => k + 1)}>
              <RefreshCw size={16} />
              重新加载
            </button>
            <button type="button" className="player-btn text" onClick={handleClose}>
              返回
            </button>
          </div>
        </div>
      );
    }
    if (detailError) {
      return (
        <div className="player-overlay" role="alertdialog" aria-label="无法加载影片详情">
          <div className="player-overlay-icon error">
            <TriangleAlert size={32} />
          </div>
          <h2>无法加载影片信息</h2>
          <p>{detailError}</p>
          <div className="player-overlay-actions">
            <button type="button" className="player-btn text is-on" onClick={() => setDetailReload((k) => k + 1)}>
              <RefreshCw size={16} />
              重试
            </button>
            <button type="button" className="player-btn text" onClick={handleClose}>
              返回
            </button>
          </div>
        </div>
      );
    }
    if (ended && nextCount == null) {
      return (
        <div className="player-overlay" role="dialog" aria-label="播放结束">
          <div className="player-overlay-icon">
            <Clapperboard size={32} />
          </div>
          <h2>播放结束</h2>
          <p>
            {title}
            {episodeTitle ? ` · ${episodeTitle}` : ''}
          </p>
          <div className="player-overlay-actions">
            <button type="button" className="player-btn text is-on" onClick={replay}>
              <RotateCcw size={16} />
              重播
            </button>
            {hasNext && (
              <button type="button" className="player-btn text" onClick={goNext}>
                <SkipForward size={16} />
                下一集
              </button>
            )}
            {lines.length > 0 && (
              <button
                type="button"
                className="player-btn text"
                onClick={() => {
                  setPanelTab('episodes');
                  setPanelOpen(true);
                }}
              >
                <List size={16} />
                选集
              </button>
            )}
            <button type="button" className="player-btn text" onClick={handleClose}>
              返回
            </button>
          </div>
        </div>
      );
    }
    return null;
  })();

  const showBuffering = (resolving || buffering || detailLoading) && !errorState && !ended && !resumePending;
  const bufferingLabel = resolving || detailLoading ? '正在解析播放线路…' : '缓冲中…';

  return (
    <div
      className={`player${idle ? ' is-idle' : ''}`}
      onMouseMove={bump}
      onClick={(e) => {
        const el = e.target as HTMLElement;
        if (el.closest('button, input, .scrubber, .player-panel, .player-float-card, .player-overlay, .player-modal-layer, .player-help-layer')) return;
        if (errorRef.current || resumePendingRef.current || helpOpenRef.current) return;
        bump();
        togglePlay();
      }}
      onDoubleClick={(e) => {
        const el = e.target as HTMLElement;
        if (el.closest('button, input, .scrubber, .player-panel, .player-float-card, .player-overlay, .player-modal-layer, .player-help-layer')) return;
        void toggleFullscreen();
      }}
    >
      <div className="player-stage">
        {mock ? (
          <div className={`player-mock ${tintClass(title)}`}>
            <div className="player-mock-art">{title}</div>
            <div className="player-mock-note">本地预览 · 模拟播放{episodeTitle ? ` · ${episodeTitle}` : ''}</div>
          </div>
        ) : (
          <video
            ref={videoRef}
            className="player-video"
            playsInline
            preload="auto"
            onLoadedMetadata={onLoadedMetadata}
            onDurationChange={onDurationChange}
            onTimeUpdate={onTimeUpdate}
            onProgress={onProgressEvt}
            onPlay={onPlayEvt}
            onPlaying={() => {
              setBuffering(false);
              setPlaying(true);
            }}
            onPause={onPauseEvt}
            onWaiting={() => setBuffering(true)}
            onCanPlay={() => setBuffering(false)}
            onEnded={onEndedEvt}
            onError={onVideoError}
          />
        )}
      </div>

      {showBuffering && (
        <div className="player-buffering" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <span className="player-buffering-text">{bufferingLabel}</span>
        </div>
      )}

      {overlay}

      {resumePending && (
        <div className="player-float-card left" role="dialog" aria-label="继续播放">
          <div className="grow">
            <b>从上次位置继续观看</b>
            <small>
              {title}
              {episodeTitle ? ` · ${episodeTitle}` : ''} · 上次看到 {formatTime(request.startPosition)}
            </small>
          </div>
          <button type="button" className="player-pill primary" data-focusable onClick={() => decideResume(true)}>
            继续播放
          </button>
          <button type="button" className="player-pill" data-focusable onClick={() => decideResume(false)}>
            从头播放
          </button>
        </div>
      )}

      {ended && nextCount != null && hasNext && (
        <div className="player-float-card right" role="dialog" aria-label="即将播放下一集">
          <div className="grow">
            <b>
              {nextCount} 秒后播放下一集
            </b>
            <small>
              {episodeDisplayName(episodes[safeEp + 1]?.name ?? '', safeEp + 1)}
            </small>
          </div>
          <button type="button" className="player-pill primary" data-focusable onClick={goNext}>
            立即播放
          </button>
          <button type="button" className="player-pill" data-focusable onClick={clearNext}>
            取消
          </button>
        </div>
      )}

      {introPrompt && !ended && !resumePending && (
        <div className="player-float-card right" role="dialog" aria-label="片头提示">
          <div className="grow">
            <b>片头片段</b>
            <small>
              片头 {formatTime(resolvedSkip.introStart)} – {formatTime(resolvedSkip.introEnd)} · 是否跳过？
            </small>
          </div>
          <button
            type="button"
            className="player-pill primary"
            data-focusable
            onClick={() => doSkipIntro(resolvedSkip.introEnd)}
          >
            跳过片头
          </button>
          <button type="button" className="player-pill" data-focusable onClick={dismissIntro}>
            继续观看
          </button>
        </div>
      )}

      {outroPrompt && !ended && !introPrompt && !resumePending && (
        <div className="player-float-card right" role="dialog" aria-label="片尾提示">
          <div className="grow">
            <b>片尾片段</b>
            <small>
              片尾 {formatTime(resolvedSkip.outroStart)} –{' '}
              {formatTime(outroBoundary(resolvedSkip, duration) || duration)} ·{' '}
              {hasNext ? '跳过并播放下一集' : '跳过并结束本集'}
            </small>
          </div>
          <button type="button" className="player-pill primary" data-focusable onClick={doSkipOutro}>
            跳过片尾
          </button>
          <button type="button" className="player-pill" data-focusable onClick={dismissOutro}>
            继续观看
          </button>
        </div>
      )}

      <div className={`player-chrome${chromeVisible ? ' is-visible' : ''}`}>
        <div className="player-scrim-top" />
        <div className="player-scrim-bottom" />
        <div className="player-top">
          <button type="button" className="player-btn close" onClick={handleClose} aria-label="关闭播放器" title="关闭 (Esc)">
            <X size={22} />
          </button>
          <div className="player-drag-fill" data-tauri-drag-region onDoubleClick={() => void toggleFullscreen()} />
          <div className="player-title-block">
            <b>{title}</b>
            <small>{subtitleParts || item.site_name || '内置播放器'}</small>
          </div>
        </div>

        <div className="player-center">
          <button
            type="button"
            className="player-btn big"
            disabled={!hasPrev}
            onClick={goPrev}
            aria-label="上一集"
            title="上一集 (P)"
          >
            <SkipBack size={26} />
          </button>
          <button
            type="button"
            className="player-btn big"
            disabled={Boolean(errorState) || resumePending}
            onClick={() => {
              bump();
              togglePlay();
            }}
            aria-label={playing ? '暂停' : '播放'}
            title={playing ? '暂停 (空格)' : '播放 (空格)'}
          >
            {playing ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" />}
          </button>
          <button
            type="button"
            className="player-btn big"
            disabled={!hasNext}
            onClick={goNext}
            aria-label="下一集"
            title="下一集 (N)"
          >
            <SkipForward size={26} />
          </button>
        </div>

        <div className="player-bottom">
          <div className="player-scrub-row">
            <span className="player-time">{formatTime(timeDisplay)}</span>
            <Scrubber
              currentTime={currentTime}
              duration={duration}
              buffered={buffered}
              onSeek={(sec) => seekTo(sec)}
              onScrubStart={() => bump()}
              onScrubEnd={() => bump()}
              onActivity={bump}
            />
            <span className="player-time">{formatTime(duration)}</span>
          </div>
          <div className="player-controls-row">
            <button
              type="button"
              className="player-btn"
              onClick={() => {
                bump();
                togglePlay();
              }}
              aria-label={playing ? '暂停' : '播放'}
            >
              {playing ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <VolumeControl
              volume={volume}
              muted={muted}
              onToggleMute={volumeCtl.toggleMute}
              onAdjust={volumeCtl.adjust}
              onSetVolume={(v) => {
                volumeCtl.setVolume(v);
                volumeCtl.setMuted(v === 0);
              }}
              onActivity={bump}
            />
            <div className="speed-menu-wrap">
              <button
                type="button"
                className={`player-btn sm text speed-trigger${rate !== 1 ? ' is-active' : ''}`}
                onClick={() => {
                  setSpeedMenuOpen((v) => !v);
                  bump();
                }}
                title="播放速度（立即生效，本片记忆）"
                aria-label={`播放速度 ${formatRate(rate)}`}
                aria-haspopup="menu"
                aria-expanded={speedMenuOpen}
              >
                {formatRate(rate)}
              </button>
              {speedMenuOpen && (
                <ul className="speed-menu" role="menu" aria-label="播放速度">
                  <li className="speed-menu-note" role="presentation">
                    本片倍速 · 切换来源 / 线路 / 下一集保持
                  </li>
                  {SPEED_OPTIONS.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={Math.abs(s - rate) < 0.001}
                        className={Math.abs(s - rate) < 0.001 ? 'is-active' : ''}
                        onClick={() => setRateWithFeedback(s)}
                      >
                        {formatRate(s)}
                        {s === 1 ? ' 正常' : ''}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <button
              type="button"
              className="player-btn sm text"
              disabled={lines.length === 0}
              onClick={() => openPanel('episodes')}
              title="选集 (E)"
            >
              <List size={16} />
              选集
              <span className="line-label">{line?.name || ''}</span>
            </button>
            {(lines.length > 1 || sources.length > 1) && (
              <button
                type="button"
                className="player-btn sm text"
                onClick={() => openPanel('lines')}
                title="切换线路 / 来源 (L)"
              >
                <Layers size={16} />
                {sources.length > 1 ? '线路 / 来源' : '线路'}
              </button>
            )}
            <button
              type="button"
              className="player-btn sm text"
              onClick={() => openPanel('skip')}
              title="片头 / 片尾跳过"
            >
              <Clapperboard size={16} />
              跳过
            </button>
            <div className="player-controls-right">
              <button
                type="button"
                className="player-btn sm text"
                disabled={!detail || !episode}
                onClick={openExternal}
                title="使用外部播放器"
              >
                <AppWindow size={16} />
                外部播放
              </button>
              <button
                type="button"
                className="player-btn sm"
                onClick={() => {
                  setPanelOpen(false);
                  setSpeedMenuOpen(false);
                  setHelpOpen(true);
                }}
                aria-label="快捷键说明"
                title="快捷键 (?)"
              >
                <CircleHelp size={18} />
              </button>
              <button
                type="button"
                className="player-btn sm"
                onClick={() => void toggleFullscreen()}
                aria-label={fs ? '退出全屏' : '全屏'}
                title={fs ? '退出全屏 (F)' : '全屏 (F)'}
              >
                {fs ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
            </div>
          </div>
          <div className="player-hint" aria-hidden="true">
            空格 播放 / 暂停 · ← → 快退 / 快进 10 秒 · F 全屏 · N 下一集 · L 线路与来源 · E 选集 · ? 快捷键
          </div>
        </div>
      </div>

      <aside
        className={`player-panel${panelOpen ? ' is-open' : ''}`}
        aria-hidden={!panelOpen}
        aria-label="播放选项"
        data-focus-scope={panelOpen ? '' : undefined}
        onMouseMove={bump}
      >
        <div className="player-panel-head">
          <h3>播放选项</h3>
          <button type="button" className="player-btn sm" onClick={() => setPanelOpen(false)} aria-label="关闭面板">
            <X size={18} />
          </button>
        </div>
        <div className="player-panel-tabs">
          <button
            type="button"
            className={`player-panel-tab${panelTab === 'lines' ? ' is-active' : ''}`}
            data-focusable
            onClick={() => setPanelTab('lines')}
          >
            {sources.length > 1 ? '来源 / 线路' : '线路'} ({lines.length})
          </button>
          <button
            type="button"
            className={`player-panel-tab${panelTab === 'episodes' ? ' is-active' : ''}`}
            data-focusable
            onClick={() => setPanelTab('episodes')}
          >
            选集 ({episodes.length})
          </button>
          <button
            type="button"
            className={`player-panel-tab${panelTab === 'skip' ? ' is-active' : ''}`}
            data-focusable
            onClick={() => setPanelTab('skip')}
          >
            跳过
          </button>
        </div>
        <div className="player-panel-body">
          {panelTab === 'skip' ? (
            <div className="skip-form">
              <p className="skip-form-hint">
                片头、片尾时间按作品（片名 + 年份）记忆，在不同来源之间通用；仅对本片生效。当前视频时长{' '}
                {duration > 0 ? formatTime(duration) : '未知'}。
              </p>
              <p className="skip-form-hint subtle">
                时间格式 HH:MM:SS 或 MM:SS，留空表示不设置；片尾结束留空表示直到视频结束。
              </p>

              <div className="skip-mode-group">
                <span className="skip-mode-label">片头跳过</span>
                <div className="skip-mode-row" role="group" aria-label="片头跳过方式">
                  {SKIP_MODES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`player-panel-tab${skipDraft.introMode === m ? ' is-active' : ''}`}
                      aria-pressed={skipDraft.introMode === m}
                      data-focusable
                      onClick={() => setSkipDraft((d) => ({ ...d, introMode: m }))}
                    >
                      {SKIP_MODE_LABEL[m]}
                    </button>
                  ))}
                </div>
              </div>
              <SkipTimeField
                field="introStart"
                label="片头开始"
                placeholder="00:00"
                value={skipDraft.introStart}
                error={skipErrors.introStart}
                onChange={setDraftField}
                onStep={stepDraftField}
                onNow={setDraftFieldNow}
                onTest={testDraftJump}
              />
              <SkipTimeField
                field="introEnd"
                label="片头结束"
                placeholder="MM:SS"
                value={skipDraft.introEnd}
                error={skipErrors.introEnd}
                onChange={setDraftField}
                onStep={stepDraftField}
                onNow={setDraftFieldNow}
                onTest={testDraftJump}
              />

              <div className="skip-mode-group">
                <span className="skip-mode-label">片尾跳过</span>
                <div className="skip-mode-row" role="group" aria-label="片尾跳过方式">
                  {SKIP_MODES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`player-panel-tab${skipDraft.outroMode === m ? ' is-active' : ''}`}
                      aria-pressed={skipDraft.outroMode === m}
                      data-focusable
                      onClick={() => setSkipDraft((d) => ({ ...d, outroMode: m }))}
                    >
                      {SKIP_MODE_LABEL[m]}
                    </button>
                  ))}
                </div>
              </div>
              <SkipTimeField
                field="outroStart"
                label="片尾开始"
                placeholder="MM:SS"
                value={skipDraft.outroStart}
                error={skipErrors.outroStart}
                onChange={setDraftField}
                onStep={stepDraftField}
                onNow={setDraftFieldNow}
                onTest={testDraftJump}
              />
              <SkipTimeField
                field="outroEnd"
                label="片尾结束（留空 = 到结尾）"
                placeholder="留空"
                value={skipDraft.outroEnd}
                error={skipErrors.outroEnd}
                onChange={setDraftField}
                onStep={stepDraftField}
                onNow={setDraftFieldNow}
                onTest={testDraftJump}
              />

              <div className="skip-form-actions">
                <button type="button" className="btn btn-primary" data-focusable onClick={saveSkipDraft}>
                  保存
                </button>
                <button
                  type="button"
                  className="btn btn-soft"
                  data-focusable
                  disabled={!skipHasOverride}
                  onClick={restoreDefaultSkip}
                  title="清除本片单独设置，恢复全局默认"
                >
                  恢复默认
                </button>
              </div>
              <p className="skip-form-note">
                {skipHasOverride
                  ? '本片已有单独设置。'
                  : `当前沿用全局默认：片头「${SKIP_MODE_LABEL[readPlayerPrefs().defaultIntroMode]}」· 片尾「${SKIP_MODE_LABEL[readPlayerPrefs().defaultOutroMode]}」。`}
                全局默认可在「设置 → 播放」中修改。
              </p>
            </div>
          ) : panelTab === 'lines' ? (
            <>
              {sources.length > 1 && (
                <>
                  <div className="player-panel-subhead">来源（切换后保留进度）</div>
                  {sources.map((s) => {
                    const active = detail
                      ? s.key === playerSourceKey(detail.item.site_id, detail.item.key)
                      : false;
                    const busy = sourceSwitchingKey === s.key;
                    return (
                      <button
                        key={s.key}
                        type="button"
                        className={`player-source-item${active ? ' is-active' : ''}`}
                        data-focusable
                        disabled={busy}
                        onClick={() => {
                          if (!active) void switchSource(s);
                        }}
                      >
                        <span className="idx">
                          {busy ? <span className="spinner sm" /> : <Server size={14} />}
                        </span>
                        <span className="grow">
                          {s.siteName}
                          {s.sourceName ? <small className="player-source-sub"> · {s.sourceName}</small> : null}
                        </span>
                        {active ? <small>当前</small> : <small>{busy ? '切换中…' : '切换'}</small>}
                      </button>
                    );
                  })}
                  <div className="player-panel-subhead">线路</div>
                </>
              )}
              {lines.length === 0 ? (
                <div className="player-panel-empty">没有可用的播放线路</div>
              ) : (
                lines.map((l, i) => (
                  <button
                    key={`${l.name}:${i}`}
                    type="button"
                    className={`player-line-item${i === safeLine ? ' is-active' : ''}`}
                    data-focusable
                    onClick={() => {
                      switchLine(i);
                      setPanelTab('episodes');
                    }}
                  >
                    <span className="idx">{String(i + 1).padStart(2, '0')}</span>
                    <span className="grow">{l.name || `线路 ${i + 1}`}</span>
                    <small>{l.episodes.length} 集</small>
                  </button>
                ))
              )}
            </>
          ) : episodes.length === 0 ? (
            <div className="player-panel-empty">该线路没有剧集</div>
          ) : (
            episodes.map((ep, i) => {
              const label = episodeLabel(ep.name, i);
              return (
                <button
                  key={`${ep.name}:${i}`}
                  type="button"
                  className={`player-ep-item${i === safeEp ? ' is-active' : ''}`}
                  data-focusable
                  title={label.full || label.primary}
                  onClick={() => {
                    switchEpisode(i);
                    setPanelOpen(false);
                  }}
                >
                  <span className="idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="grow">
                    {label.secondary ? `${label.primary} · ${label.secondary}` : label.primary}
                  </span>
                  {i === safeEp && <small>播放中</small>}
                </button>
              );
            })
          )}
        </div>
      </aside>

      {helpOpen && (
        <div
          className="player-help-layer"
          role="dialog"
          aria-modal="true"
          aria-label="快捷键说明"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHelpOpen(false);
          }}
        >
          <div className="player-help-card">
            <div className="player-help-head">
              <h3>快捷键</h3>
              <button
                type="button"
                className="player-btn sm"
                onClick={() => setHelpOpen(false)}
                aria-label="关闭快捷键说明"
              >
                <X size={18} />
              </button>
            </div>
            <ul className="player-help-list">
              <li>
                <kbd>空格</kbd> / <kbd>K</kbd>
                <span>播放 / 暂停</span>
              </li>
              <li>
                <kbd>←</kbd> / <kbd>→</kbd>
                <span>后退 / 前进 10 秒（按住 Shift 为 30 秒）</span>
              </li>
              <li>
                <kbd>↑</kbd> / <kbd>↓</kbd>
                <span>音量加 / 减</span>
              </li>
              <li>
                <kbd>M</kbd>
                <span>静音 / 取消静音</span>
              </li>
              <li>
                <kbd>F</kbd>
                <span>切换全屏</span>
              </li>
              <li>
                <kbd>N</kbd> / <kbd>PageDown</kbd>
                <span>下一集</span>
              </li>
              <li>
                <kbd>P</kbd> / <kbd>PageUp</kbd>
                <span>上一集</span>
              </li>
              <li>
                <kbd>L</kbd>
                <span>打开线路 / 来源面板</span>
              </li>
              <li>
                <kbd>E</kbd>
                <span>打开选集面板</span>
              </li>
              <li>
                <kbd>?</kbd>
                <span>显示 / 关闭本说明</span>
              </li>
              <li>
                <kbd>Esc</kbd>
                <span>关闭面板 / 说明；再按一次关闭播放器</span>
              </li>
            </ul>
            <p className="player-help-note">
              双击画面切换全屏，单击画面播放 / 暂停；片头 / 片尾提示出现时可直接点击提示卡片上的按钮。
            </p>
          </div>
        </div>
      )}

      {extOpen && detail && episode && (
        <div className="player-modal-layer">
          <ExternalLaunch
            top
            item={item}
            lineIndex={safeLine}
            episodeIndex={safeEp}
            episodeName={episode.name}
            positionSec={timeRef.current}
            preResolved={resolved}
            onLaunched={() => {
              keepSessionRef.current = true;
              void saveProgressNow();
              track('external_play_request', { kind: resolved?.kind ?? 'unknown' });
            }}
            onUseBuiltIn={() => setExtOpen(false)}
            onClose={() => {
              setExtOpen(false);
              if (keepSessionRef.current) {
                closePlayer();
              }
            }}
          />
        </div>
      )}

    </div>
  );
}

// ---------------------------------------------------------------------------
// Live player
// ---------------------------------------------------------------------------

function LivePlayer({ request }: { request: LivePlayerRequest }) {
  const { closePlayer, toast, bumpLibrary } = useStore();
  const [channel, setChannel] = useState<LiveChannel>(request.channel);
  const channelRef = useRef(channel);
  channelRef.current = channel;

  const [playback, setPlayback] = useState<LivePlayback | null>(null);
  const [resolving, setResolving] = useState(true);
  const [buffering, setBuffering] = useState(true);
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const [errorState, setErrorState] = useState<PlayerError | null>(null);
  const errorRef = useRef(errorState);
  errorRef.current = errorState;
  const [favorited, setFavorited] = useState(false);
  const [favId, setFavId] = useState<number | null>(null);
  const [favBusy, setFavBusy] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const sessionIdRef = useRef<string | null>(null);
  const seqRef = useRef(0);
  const retriesRef = useRef(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const mock = !isTauri || playback?.kind === 'mock';
  const { fs, toggle: toggleFullscreen } = useFullscreen();
  const volumeCtl = useVolume(videoRef);
  const { volume, muted } = volumeCtl;

  const clearReconnect = useCallback(() => {
    if (reconnectTimerRef.current != null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const closeSession = useCallback(() => {
    const sid = sessionIdRef.current;
    sessionIdRef.current = null;
    if (sid) call('proxy_session_close', { sessionId: sid }).catch(() => {});
  }, []);

  const diagnoseAndFail = useCallback(async (channelId: number, code: number, detail: string, suggestion?: string) => {
    if (!mountedRef.current) return;
    let msg = suggestion ?? '播放失败，请稍后重试。';
    let reasonType = 'network_error';
    try {
      const d = await call<LiveDiagnose>('live_diagnose', { channelId, errorCode: code, message: detail });
      msg = suggestion ?? d.suggestion;
      reasonType = d.reason_type;
    } catch {
      /* use fallback suggestion */
    }
    if (!mountedRef.current) return;
    setErrorState({ kind: 'live', code, message: detail, suggestion: msg, reasonType });
    setBuffering(false);
    setPlaying(false);
    setResolving(false);
  }, []);

  const switchChannelFn = useCallback(
    async (channelId: number, mode: 'select' | 'up' | 'down', reconnect = false) => {
      clearReconnect();
      const seq = ++seqRef.current;
      closeSession();
      if (!reconnect) {
        retriesRef.current = 0;
        setErrorState(null);
        setResolving(true);
        setBuffering(true);
        setPlaying(false);
        setPlayback(null);
      }
      try {
        const res = await call<LivePlayback>('live_channel_switch', {
          channelId,
          mode,
          requestId: `live-${seq}`,
        });
        if (seq !== seqRef.current) {
          if (res.session_id) call('proxy_session_close', { sessionId: res.session_id }).catch(() => {});
          return;
        }
        if (!mountedRef.current) {
          if (res.session_id) call('proxy_session_close', { sessionId: res.session_id }).catch(() => {});
          return;
        }
        setChannel(res.channel);
        channelRef.current = res.channel;
        sessionIdRef.current = res.session_id ?? null;
        setErrorState(null);
        setResolving(false);
        const bad =
          res.kind === 'unsupported' ||
          res.kind === 'flv' ||
          (!res.proxy_url && !/^https?:\/\//i.test(res.url) && res.kind !== 'mock');
        if (bad) {
          setPlayback(null);
          setBuffering(false);
          setPlaying(false);
          void diagnoseAndFail(
            res.channel.id,
            2005,
            '频道地址暂不支持内置播放',
            '该频道暂不支持内置播放，可以尝试切换相邻频道，或刷新直播源后重试。',
          );
          return;
        }
        if (!reconnect) retriesRef.current = 0;
        setPlayback(res);
        setBuffering(true);
      } catch (e) {
        if (seq !== seqRef.current) return;
        const code = errorCode(e);
        const msg = errorMessage(e);
        if (retriesRef.current < 2) {
          retriesRef.current += 1;
          setBuffering(true);
          setPlaying(false);
          reconnectTimerRef.current = window.setTimeout(() => {
            reconnectTimerRef.current = null;
            void switchChannelRef.current(channelRef.current.id, 'select', true);
          }, 1200 * retriesRef.current);
          return;
        }
        void diagnoseAndFail(channelId, code, msg);
      }
    },
    [clearReconnect, closeSession, diagnoseAndFail],
  );
  const switchChannelRef = useRef(switchChannelFn);
  switchChannelRef.current = switchChannelFn;

  const liveFailureRef = useRef<(code: number, message: string) => void>(() => {});
  liveFailureRef.current = (code: number, message: string) => {
    if (errorRef.current) return;
    if (retriesRef.current < 2) {
      retriesRef.current += 1;
      setBuffering(true);
      setPlaying(false);
      clearReconnect();
      const attempt = retriesRef.current;
      reconnectTimerRef.current = window.setTimeout(() => {
        reconnectTimerRef.current = null;
        void switchChannelRef.current(channelRef.current.id, 'select', true);
      }, 1000 * attempt);
      return;
    }
    setBuffering(false);
    setPlaying(false);
    void diagnoseAndFail(channelRef.current.id, code, message);
  };

  // Initial tune-in + cleanup.
  useEffect(() => {
    mountedRef.current = true;
    void switchChannelRef.current(request.channel.id, 'select', false);
    return () => {
      mountedRef.current = false;
      clearReconnect();
      closeSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Favorite state for the current channel.
  useEffect(() => {
    let cancelled = false;
    setFavorited(false);
    setFavId(null);
    call<Page<Favorite>>('favorite_list', { targetType: 'live', page: 1, pageSize: 120 })
      .then((p) => {
        if (cancelled) return;
        const f = (p.items ?? []).find((x) => x.item_key === `live:${channel.id}`);
        setFavorited(Boolean(f));
        setFavId(f?.id ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [channel.id]);

  // Real stream attachment.
  useEffect(() => {
    if (!playback || mock) return;
    const video = videoRef.current;
    if (!video) return;
    const srcUrl = playback.proxy_url || playback.url;
    let hls: Hls | null = null;
    let destroyed = false;
    video.volume = volumeCtl.latestRef.current.volume;
    video.muted = volumeCtl.latestRef.current.muted;
    video.playbackRate = 1;

    if (playback.kind === 'hls') {
      if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true, lowLatencyMode: false, backBufferLength: 30, liveSyncDurationCount: 3 });
        hls.loadSource(srcUrl);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (!data.fatal || destroyed) return;
          const code = data.type === Hls.ErrorTypes.NETWORK_ERROR ? 2004 : 3003;
          liveFailureRef.current(code, `直播流播放失败：${String(data.details || data.type)}`);
        });
      } else {
        video.src = srcUrl;
      }
    } else {
      video.src = srcUrl;
    }
    video.play().catch(() => {});

    return () => {
      destroyed = true;
      if (hls) {
        try {
          hls.destroy();
        } catch {
          /* ignore */
        }
      }
      try {
        video.pause();
      } catch {
        /* ignore */
      }
      video.removeAttribute('src');
      try {
        video.load();
      } catch {
        /* ignore */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playback, mock]);

  // Mock live clock (state only).
  const mockActive = mock && Boolean(playback) && !errorState;
  useEffect(() => {
    if (!mockActive) return;
    setResolving(false);
    setBuffering(false);
    setPlaying(true);
    playingRef.current = true;
  }, [mockActive]);

  // Apply volume.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = volume;
    v.muted = muted;
  }, [volume, muted, playback]);

  // ----- actions -----
  const togglePlay = useCallback(() => {
    if (errorRef.current) return;
    if (mock) {
      const next = !playingRef.current;
      playingRef.current = next;
      setPlaying(next);
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, [mock]);

  const handleClose = useCallback(() => closePlayer(), [closePlayer]);

  const nextChannel = useCallback(() => {
    void switchChannelRef.current(channelRef.current.id, 'down', false);
  }, []);
  const prevChannel = useCallback(() => {
    void switchChannelRef.current(channelRef.current.id, 'up', false);
  }, []);
  const reconnect = useCallback(() => {
    void switchChannelRef.current(channelRef.current.id, 'select', false);
  }, []);

  const toggleFavorite = async () => {
    if (favBusy) return;
    setFavBusy(true);
    try {
      if (favorited && favId != null) {
        await call('live_channel_favorite_remove', { favoriteId: favId });
        setFavorited(false);
        setFavId(null);
        bumpLibrary();
        toast('已取消收藏', 'info');
      } else {
        const f = await call<Favorite>('live_channel_favorite_add', { channelId: channel.id });
        setFavorited(true);
        setFavId(f.id);
        bumpLibrary();
        toast('已收藏频道', 'success');
      }
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setFavBusy(false);
    }
  };

  const holdChrome = !playing || Boolean(errorState) || resolving || buffering || Boolean(playback && mock && false);
  const { visible: chromeVisible, idle, bump } = useChromeIdle(playing, holdChrome);

  // Keyboard shortcuts.
  const actionsRef = useRef({
    togglePlay,
    adjustVolume: volumeCtl.adjust,
    toggleMute: volumeCtl.toggleMute,
    toggleFullscreen,
    handleClose,
    nextChannel,
    prevChannel,
    reconnect,
    bump,
  });
  actionsRef.current = {
    togglePlay,
    adjustVolume: volumeCtl.adjust,
    toggleMute: volumeCtl.toggleMute,
    toggleFullscreen,
    handleClose,
    nextChannel,
    prevChannel,
    reconnect,
    bump,
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      const a = actionsRef.current;
      if (e.key === 'Escape') {
        e.preventDefault();
        a.handleClose();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      switch (e.key) {
        case ' ':
        case 'k':
        case 'K':
          e.preventDefault();
          a.bump();
          a.togglePlay();
          break;
        case 'ArrowUp':
          e.preventDefault();
          a.bump();
          a.adjustVolume(0.05);
          break;
        case 'ArrowDown':
          e.preventDefault();
          a.bump();
          a.adjustVolume(-0.05);
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          a.toggleFullscreen();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          a.toggleMute();
          break;
        case 'n':
        case 'N':
        case 'PageDown':
          e.preventDefault();
          a.nextChannel();
          break;
        case 'p':
        case 'P':
        case 'PageUp':
          e.preventDefault();
          a.prevChannel();
          break;
        case 'r':
        case 'R':
          e.preventDefault();
          a.reconnect();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Media events.
  const onPlayEvt = () => {
    playingRef.current = true;
    setPlaying(true);
    setBuffering(false);
    retriesRef.current = 0;
    bump();
  };
  const onPauseEvt = () => {
    playingRef.current = false;
    setPlaying(false);
  };
  const onPlayingEvt = () => {
    playingRef.current = true;
    setPlaying(true);
    setBuffering(false);
    retriesRef.current = 0;
  };
  const onVideoError = () => {
    if (errorRef.current) return;
    liveFailureRef.current(4001, '直播画面加载失败');
  };

  const title = channel.name || request.channel.name || '直播频道';
  const subtitle = [channel.group_name, channel.tvg_id ? channel.tvg_id : '直播'].filter(Boolean).join(' · ');
  const showBuffering = (resolving || buffering) && !errorState && Boolean(playback || resolving);
  const bufferingLabel = resolving ? '正在加载直播线路…' : '缓冲中…';

  const overlay = errorState ? (
    <div className="player-overlay" role="alertdialog" aria-label="直播播放失败">
      <div className="player-overlay-icon error">
        {errorState.reasonType === 'source_invalid' ? <WifiOff size={32} /> : <TriangleAlert size={32} />}
      </div>
      <h2>直播播放失败</h2>
      <p>{errorState.suggestion || errorState.message}</p>
      <div className="player-diag">
        <b>诊断：</b>
        {errorState.reasonType === 'source_invalid' ? '直播源可能已失效' : '网络连接异常'}
        {errorState.message ? ` · ${errorState.message}` : ''}
      </div>
      <div className="player-overlay-actions">
        <button type="button" className="player-btn text is-on" onClick={reconnect}>
          <RefreshCw size={16} />
          重试
        </button>
        <button type="button" className="player-btn text" onClick={prevChannel}>
          <SkipBack size={16} />
          上一频道
        </button>
        <button type="button" className="player-btn text" onClick={nextChannel}>
          <SkipForward size={16} />
          下一频道
        </button>
        <button type="button" className="player-btn text" onClick={handleClose}>
          返回
        </button>
      </div>
    </div>
  ) : null;

  return (
    <div
      className={`player${idle ? ' is-idle' : ''}`}
      onMouseMove={bump}
      onClick={(e) => {
        const el = e.target as HTMLElement;
        if (el.closest('button, input, .player-panel, .player-overlay')) return;
        if (errorRef.current) return;
        bump();
        togglePlay();
      }}
      onDoubleClick={(e) => {
        const el = e.target as HTMLElement;
        if (el.closest('button, input, .player-panel, .player-overlay')) return;
        void toggleFullscreen();
      }}
    >
      <div className="player-stage">
        {mock ? (
          <div className={`player-mock ${tintClass(title)}`}>
            <div className="player-mock-art">{title}</div>
            <div className="player-mock-note">本地预览 · 模拟直播 · {channel.group_name || '直播'}</div>
          </div>
        ) : (
          <video
            ref={videoRef}
            className="player-video"
            playsInline
            preload="auto"
            onPlay={onPlayEvt}
            onPlaying={onPlayingEvt}
            onPause={onPauseEvt}
            onWaiting={() => setBuffering(true)}
            onCanPlay={() => setBuffering(false)}
            onError={onVideoError}
            onClick={() => {
              if (!chromeVisible) bump();
            }}
          />
        )}
      </div>

      {showBuffering && !mockActive && (
        <div className="player-buffering" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <span className="player-buffering-text">{bufferingLabel}</span>
        </div>
      )}

      {overlay}

      <div className={`player-chrome${chromeVisible ? ' is-visible' : ''}`}>
        <div className="player-scrim-top" />
        <div className="player-scrim-bottom" />
        <div className="player-top">
          <button type="button" className="player-btn close" onClick={handleClose} aria-label="关闭播放器" title="关闭 (Esc)">
            <X size={22} />
          </button>
          <div className="player-drag-fill" data-tauri-drag-region onDoubleClick={() => void toggleFullscreen()} />
          <div className="player-title-block">
            <b>{title}</b>
            <small>{subtitle}</small>
          </div>
          <span className="player-live-badge">
            <i />
            LIVE
          </span>
        </div>

        <div className="player-center">
          <button type="button" className="player-btn big" onClick={prevChannel} aria-label="上一频道" title="上一频道 (P)">
            <SkipBack size={26} />
          </button>
          <button
            type="button"
            className="player-btn big"
            disabled={Boolean(errorState)}
            onClick={() => {
              bump();
              togglePlay();
            }}
            aria-label={playing ? '暂停' : '播放'}
            title={playing ? '暂停 (空格)' : '播放 (空格)'}
          >
            {playing ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" />}
          </button>
          <button type="button" className="player-btn big" onClick={nextChannel} aria-label="下一频道" title="下一频道 (N)">
            <SkipForward size={26} />
          </button>
        </div>

        <div className="player-bottom">
          <div className="player-controls-row">
            <button
              type="button"
              className="player-btn"
              onClick={() => {
                bump();
                togglePlay();
              }}
              aria-label={playing ? '暂停' : '播放'}
            >
              {playing ? <Pause size={20} /> : <Play size={20} />}
            </button>
            <VolumeControl
              volume={volume}
              muted={muted}
              onToggleMute={volumeCtl.toggleMute}
              onAdjust={volumeCtl.adjust}
              onSetVolume={(v) => {
                volumeCtl.setVolume(v);
                volumeCtl.setMuted(v === 0);
              }}
              onActivity={bump}
            />
            <button type="button" className="player-btn sm text" onClick={prevChannel} title="上一频道 (P)">
              <SkipBack size={16} />
              上一频道
            </button>
            <button type="button" className="player-btn sm text" onClick={nextChannel} title="下一频道 (N)">
              下一频道
              <SkipForward size={16} />
            </button>
            <button
              type="button"
              className={`player-btn sm${favorited ? ' is-on' : ''}`}
              disabled={favBusy}
              onClick={() => void toggleFavorite()}
              aria-label={favorited ? '取消收藏频道' : '收藏频道'}
              aria-pressed={favorited}
              title={favorited ? '取消收藏' : '收藏频道'}
            >
              <Star size={18} fill={favorited ? 'currentColor' : 'none'} />
            </button>
            <div className="player-controls-right">
              <button type="button" className="player-btn sm text" onClick={reconnect} title="重新连接 (R)">
                <RefreshCw size={16} />
                重新连接
              </button>
              <button
                type="button"
                className="player-btn sm"
                onClick={() => void toggleFullscreen()}
                aria-label={fs ? '退出全屏' : '全屏'}
                title={fs ? '退出全屏 (F)' : '全屏 (F)'}
              >
                {fs ? <Minimize size={18} /> : <Maximize size={18} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

export function Player({ request }: { request: PlayerRequest }) {
  if (request.kind === 'live') return <LivePlayer request={request} />;
  return <VodPlayer request={request} />;
}
