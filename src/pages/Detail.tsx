import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  AppWindow,
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Play,
  RefreshCw,
  Server,
} from 'lucide-react';
import { ExternalLaunch } from '../components/ExternalLaunch';
import { PosterMedia } from '../components/Poster';
import { LoadingBlock, StateView } from '../components/ui';
import { call, errorMessage, listenEvent } from '../lib/ipc';
import { episodeDisplayName, episodeLabel } from '../lib/episode';
import { formatTime, isFinished, joinMeta, progressRatio, tintClass } from '../lib/format';
import { usePoster } from '../lib/poster';
import {
  patchTitleMemory,
  readTitleMemory,
  sourceMemoryOf,
  type TitleMemory,
} from '../lib/playback';
import { useStore } from '../store';
import type {
  Detail,
  DetailPeek,
  Favorite,
  MediaItem,
  Page,
  PlayLine,
  SiteRef,
  VodDetailRefreshedEvent,
  WatchHistory,
} from '../types';

export interface DetailPageProps {
  siteId: number;
  itemKey: string;
  seedItem?: MediaItem;
  autoPlay?: boolean;
}

/** Long series are split into pages of this many episodes (e.g. 1–50, 51–100). */
const EP_CHUNK = 50;

interface SourceEntry {
  /** `${siteId}:${itemKey}` */
  key: string;
  siteId: number;
  itemKey: string;
  siteKey: string;
  siteName: string;
  sourceId: number;
  sourceName: string;
  lineCount?: number;
  episodeCount?: number;
  status?: 'loading' | 'error';
}

function sourceKey(siteId: number, itemKey: string): string {
  return `${siteId}:${itemKey}`;
}

let detailRidSeq = 0;
function nextDetailRid(prefix: string): string {
  detailRidSeq += 1;
  return `${prefix}-${Date.now().toString(36)}-${detailRidSeq}`;
}

function toAltRefs(pool: SourceEntry[], activeSiteId: number, activeItemKey: string): SiteRef[] {
  return pool
    .filter((e) => !(e.siteId === activeSiteId && e.itemKey === activeItemKey))
    .map((e) => ({
      source_id: e.sourceId,
      source_name: e.sourceName,
      site_id: e.siteId,
      site_name: e.siteName,
      item_key: e.itemKey,
    }));
}

function maxEpisodes(lines: PlayLine[]): number {
  return lines.reduce((m, l) => Math.max(m, l.episodes.length), 0);
}

/** Merge a loaded detail (and its known alt sources) into the source pool; the active source moves first. */
function mergeSourcePool(
  prev: SourceEntry[],
  item: MediaItem,
  lines: PlayLine[],
  isActiveSource: boolean,
): SourceEntry[] {
  const next = prev.map((e) => ({ ...e }));
  const activeKey = sourceKey(item.site_id, item.key);

  const upsert = (
    ref: {
      site_id: number;
      item_key: string;
      site_key?: string;
      site_name?: string;
      source_name?: string;
      source_id?: number;
    },
    active: boolean,
    lineCount?: number,
    episodeCount?: number,
  ) => {
    const key = sourceKey(ref.site_id, ref.item_key);
    const idx = next.findIndex((e) => e.key === key);
    const kept = idx >= 0 ? next[idx] : null;
    const entry: SourceEntry = {
      key,
      siteId: ref.site_id,
      itemKey: ref.item_key,
      siteKey: ref.site_key ?? kept?.siteKey ?? '',
      siteName: ref.site_name || kept?.siteName || `站点 ${ref.site_id}`,
      sourceId: ref.source_id ?? kept?.sourceId ?? 0,
      sourceName: ref.source_name ?? kept?.sourceName ?? '',
      lineCount: active ? lineCount ?? kept?.lineCount : kept?.lineCount,
      episodeCount: active ? episodeCount ?? kept?.episodeCount : kept?.episodeCount,
    };
    if (idx >= 0) next[idx] = entry;
    else next.push(entry);
  };

  upsert(
    {
      site_id: item.site_id,
      item_key: item.key,
      site_key: item.site_key,
      site_name: item.site_name,
      source_name: item.source_name,
      source_id: item.source_id,
    },
    isActiveSource,
    isActiveSource ? lines.length : undefined,
    isActiveSource ? maxEpisodes(lines) : undefined,
  );
  for (const a of item.alt_sources ?? []) {
    if (sourceKey(a.site_id, a.item_key) === activeKey) continue;
    upsert(a, false);
  }
  const ai = next.findIndex((e) => e.key === activeKey);
  if (ai > 0) {
    const [cur] = next.splice(ai, 1);
    next.unshift(cur);
  }
  return next;
}

/** Choose the initial 线路/集数 from this source's history, else remembered line, else first. */
function pickInitialSelection(
  d: Detail,
  mem: TitleMemory | null,
  h: WatchHistory | null,
): { li: number; ei: number } {
  const lines = d.lines;
  if (lines.length === 0) return { li: 0, ei: 0 };
  if (h) {
    const li = Math.max(0, Math.min(h.line_index, lines.length - 1));
    const eps = lines[li]?.episodes.length ?? 0;
    const ei = Math.max(0, Math.min(h.episode_index, Math.max(0, eps - 1)));
    return { li, ei };
  }
  let li = 0;
  if (mem) {
    if (mem.lineName) {
      const byName = lines.findIndex((l) => l.name === mem.lineName);
      if (byName >= 0) li = byName;
      else if (typeof mem.lineIndex === 'number' && mem.lineIndex >= 0 && mem.lineIndex < lines.length) li = mem.lineIndex;
    } else if (typeof mem.lineIndex === 'number' && mem.lineIndex >= 0 && mem.lineIndex < lines.length) {
      li = mem.lineIndex;
    }
  }
  return { li, ei: 0 };
}

export function DetailPage({ siteId, itemKey, seedItem, autoPlay }: DetailPageProps) {
  const { openPlayer, navigate, back, toast, bumpLibrary, libraryVersion } = useStore();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [histAll, setHistAll] = useState<WatchHistory[]>([]);
  const [favs, setFavs] = useState<Favorite[]>([]);
  const [favBusy, setFavBusy] = useState(false);
  const [pool, setPool] = useState<SourceEntry[]>([]);
  const [selectedLine, setSelectedLine] = useState(0);
  const [selectedEpisode, setSelectedEpisode] = useState(0);
  const [epRange, setEpRange] = useState(0);
  const [descExpanded, setDescExpanded] = useState(false);
  const [extOpen, setExtOpen] = useState(false);
  const [switchingTo, setSwitchingTo] = useState<string | null>(null);

  const autoPlayedRef = useRef(false);
  const openPlayerRef = useRef(openPlayer);
  openPlayerRef.current = openPlayer;
  const seedRef = useRef(seedItem);
  seedRef.current = seedItem;
  const detailRef = useRef(detail);
  detailRef.current = detail;
  const histAllRef = useRef(histAll);
  histAllRef.current = histAll;
  const poolRef = useRef(pool);
  poolRef.current = pool;
  const switchingRef = useRef(false);
  const loadSeqRef = useRef(0);
  const activeRidRef = useRef<string | null>(null);
  const selectedLineRef = useRef(selectedLine);
  selectedLineRef.current = selectedLine;
  const selectedEpisodeRef = useRef(selectedEpisode);
  selectedEpisodeRef.current = selectedEpisode;

  const item: MediaItem | null = detail?.item ?? seedItem ?? null;
  const ambientUrl = item?.backdrop_url || item?.cover_url || '';
  const { src: ambientSrc } = usePoster(ambientUrl, item?.site_id ?? siteId);

  // Progressive load:
  //  1. `vod_detail_cache_peek` paints cached metadata / stale lines immediately (no network).
  //  2. `vod_detail` at user priority 0 fetches or revalidates and returns the full detail;
  //     stale hits also trigger a deduped backend refresh delivered via
  //     the `vod_detail:refreshed` event below.
  //  3. History/favorites and a remembered-source restore run alongside the network call.
  useEffect(() => {
    let cancelled = false;
    const seq = ++loadSeqRef.current;
    const alive = () => !cancelled && seq === loadSeqRef.current;
    switchingRef.current = false;
    setSwitchingTo(null);
    setLoading(true);
    setError(null);
    setDetail(null);
    setPool([]);
    setHistAll([]);
    setSelectedLine(0);
    setSelectedEpisode(0);
    setEpRange(0);
    setDescExpanded(false);

    // Cancel any request left over from the previous load / source switch.
    const prevRid = activeRidRef.current;
    if (prevRid) {
      activeRidRef.current = null;
      call('vod_detail_cancel', { requestId: prevRid }).catch(() => {});
    }
    const rid = nextDetailRid('detail');
    activeRidRef.current = rid;

    (async () => {
      const histP = call<Page<WatchHistory>>('history_list', { page: 1, pageSize: 200 }).catch(() => null);
      const favP = call<Page<Favorite>>('favorite_list', { targetType: 'vod', page: 1, pageSize: 500 }).catch(() => null);

      // ----- Step 1: paint whatever is already cached -----
      let peekDetail: Detail | null = null;
      try {
        const peek = await call<DetailPeek>('vod_detail_cache_peek', { siteId, itemKey });
        if (!alive()) return;
        if (peek?.detail) {
          peekDetail = peek.detail;
          let peekPool: SourceEntry[] = [];
          const seed = seedRef.current;
          if (seed) peekPool = mergeSourcePool(peekPool, seed, [], false);
          peekPool = mergeSourcePool(peekPool, peek.detail.item, peek.detail.lines, true);
          setDetail(peek.detail);
          setPool(peekPool);
          const prov = pickInitialSelection(peek.detail, readTitleMemory(peek.detail.item), null);
          setSelectedLine(prov.li);
          setSelectedEpisode(prov.ei);
          setEpRange(Math.floor(prov.ei / EP_CHUNK));
          // Fresh lines or stale-but-present lines are usable right away; basic-only
          // cache keeps loading=true so the lines section shows "正在刷新线路…".
          if (peek.lines_fresh || peek.detail.lines.length > 0) setLoading(false);
        }
      } catch {
        /* cache peek is best-effort */
      }
      if (!alive()) return;

      // ----- Step 2: fetch / revalidate -----
      let d: Detail;
      try {
        d = await call<Detail>('vod_detail', {
          siteId,
          itemKey,
          requestId: rid,
          priority: 0,
          fresh: reloadKey > 0,
        });
      } catch (e) {
        if (!alive()) return;
        if (activeRidRef.current === rid) activeRidRef.current = null;
        if (!peekDetail) {
          setError(errorMessage(e));
          setLoading(false);
        } else {
          // Keep the cached payload visible; only surface the error when it has no lines.
          setLoading(false);
          if (peekDetail.lines.length === 0) setError(errorMessage(e));
        }
        return;
      }
      if (!alive()) return;
      if (activeRidRef.current === rid) activeRidRef.current = null;
      // A background fallback may have delivered lines while we were awaiting;
      // never overwrite usable lines with an empty result.
      const curDetail = detailRef.current;
      if (
        curDetail &&
        curDetail.item.site_id === d.item.site_id &&
        curDetail.item.key === d.item.key &&
        curDetail.lines.length > 0 &&
        d.lines.length === 0
      ) {
        d = curDetail;
      }

      // Build the source pool from the search-result seed (may carry alt sources) + detail.
      let nextPool: SourceEntry[] = [];
      const seed = seedRef.current;
      if (seed) nextPool = mergeSourcePool(nextPool, seed, [], false);
      nextPool = mergeSourcePool(nextPool, d.item, d.lines, true);

      // First paint: the requested source is usable immediately (provisional selection,
      // refined below once history arrives).
      setDetail(d);
      setPool(nextPool);
      const prov = pickInitialSelection(d, readTitleMemory(d.item), null);
      setSelectedLine(prov.li);
      setSelectedEpisode(prov.ei);
      setEpRange(Math.floor(prov.ei / EP_CHUNK));
      setLoading(false);

      // Restore the remembered source (another source the user last used for this title)
      // when it is among the known sources of this title.
      let restoredFromMemory = false;
      const mem0 = readTitleMemory(d.item);
      const activeKey0 = sourceKey(d.item.site_id, d.item.key);
      if (mem0?.source) {
        const memSource = { siteId: mem0.source.site_id, itemKey: mem0.source.item_key };
        const memKey = sourceKey(memSource.siteId, memSource.itemKey);
        if (memKey !== activeKey0 && nextPool.some((e) => e.key === memKey)) {
          const rid2 = nextDetailRid('detail-mem');
          activeRidRef.current = rid2;
          try {
            const d2 = await call<Detail>('vod_detail', {
              siteId: memSource.siteId,
              itemKey: memSource.itemKey,
              requestId: rid2,
              priority: 0,
            });
            if (activeRidRef.current === rid2) activeRidRef.current = null;
            if (!alive()) return;
            d = d2;
            nextPool = mergeSourcePool(nextPool, d2.item, d2.lines, true);
            restoredFromMemory = true;
            setDetail(d2);
            setPool(nextPool);
            const prov2 = pickInitialSelection(d2, readTitleMemory(d2.item), null);
            setSelectedLine(prov2.li);
            setSelectedEpisode(prov2.ei);
            setEpRange(Math.floor(prov2.ei / EP_CHUNK));
          } catch {
            if (activeRidRef.current === rid2) activeRidRef.current = null;
            if (!alive()) return;
            /* remembered source failed to load: keep the requested source */
          }
        }
      }

      const [histPage, favPage] = await Promise.all([histP, favP]);
      if (!alive()) return;

      const histItems = histPage?.items ?? [];
      setHistAll(histItems);
      setFavs(favPage?.items ?? []);
      setDetail(d);
      setPool(nextPool);

      const h = histItems.find((x) => x.item.site_id === d.item.site_id && x.item.key === d.item.key) ?? null;
      const sel = pickInitialSelection(d, readTitleMemory(d.item), h);
      setSelectedLine(sel.li);
      setSelectedEpisode(sel.ei);
      setEpRange(Math.floor(sel.ei / EP_CHUNK));

      if (restoredFromMemory) {
        toast(`已恢复上次使用的来源：${d.item.site_name || d.item.site_key}`, 'info');
      }

      if (autoPlay && !autoPlayedRef.current) {
        autoPlayedRef.current = true;
        const line = d.lines[sel.li];
        if (line && line.episodes.length > 0) {
          const pos =
            h && h.line_index === sel.li && h.episode_index === sel.ei && !isFinished(h.position_sec, h.duration_sec)
              ? h.position_sec
              : 0;
          patchTitleMemory(d.item, {
            source: sourceMemoryOf(d.item),
            lineIndex: sel.li,
            lineName: line.name,
          });
          openPlayerRef.current({
            kind: 'vod',
            item: d.item,
            lineIndex: sel.li,
            episodeIndex: sel.ei,
            startPosition: pos,
            detail: d,
            altSources: toAltRefs(nextPool, d.item.site_id, d.item.key),
            skipResumePrompt: pos > 0,
          });
        }
      }
    })();
    return () => {
      cancelled = true;
      if (seq === loadSeqRef.current) {
        const r = activeRidRef.current;
        if (r) {
          activeRidRef.current = null;
          call('vod_detail_cancel', { requestId: r }).catch(() => {});
        }
      }
    };
  }, [siteId, itemKey, reloadKey, autoPlay, toast]);

  // Unmount: cancel whatever request this page still has in flight (including a
  // source switch, which increments loadSeqRef).
  useEffect(() => {
    return () => {
      const r = activeRidRef.current;
      activeRidRef.current = null;
      if (r) call('vod_detail_cancel', { requestId: r }).catch(() => {});
    };
  }, []);

  // Background refresh (stale-while-revalidate): the backend re-fetches stale lines
  // at background priority and pushes the fresh detail here. Apply it in place while
  // preserving the user's selected line/episode (clamped to the new list).
  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | null = null;
    void listenEvent<VodDetailRefreshedEvent>('vod_detail:refreshed', (p) => {
      if (disposed || !p || !p.detail) return;
      if (p.site_id !== siteId || p.item_key !== itemKey) return;
      const incoming = p.detail;
      const cur = detailRef.current;
      if (!cur) return;
      if (cur.item.site_id !== incoming.item.site_id || cur.item.key !== incoming.item.key) return;
      if (incoming.lines.length === 0 && cur.lines.length > 0) return;
      const hadEpisodes = maxEpisodes(cur.lines) > 0;
      setDetail(incoming);
      setPool((prev) => mergeSourcePool(prev, incoming.item, incoming.lines, true));
      if (hadEpisodes) {
        const li = Math.max(0, Math.min(selectedLineRef.current, Math.max(0, incoming.lines.length - 1)));
        const epCount = incoming.lines[li]?.episodes.length ?? 0;
        const ei = epCount > 0 ? Math.max(0, Math.min(selectedEpisodeRef.current, epCount - 1)) : 0;
        setSelectedLine(li);
        setSelectedEpisode(ei);
        setEpRange(Math.floor(ei / EP_CHUNK));
      } else {
        const h =
          histAllRef.current.find(
            (x) => x.item.site_id === incoming.item.site_id && x.item.key === incoming.item.key,
          ) ?? null;
        const sel = pickInitialSelection(incoming, readTitleMemory(incoming.item), h);
        setSelectedLine(sel.li);
        setSelectedEpisode(sel.ei);
        setEpRange(Math.floor(sel.ei / EP_CHUNK));
      }
      setLoading(false);
    })
      .then((off) => {
        if (disposed) off();
        else unlisten = off;
      })
      .catch(() => {});
    return () => {
      disposed = true;
      if (unlisten) unlisten();
    };
  }, [siteId, itemKey]);

  // Refresh history markers + 片单 state quietly when the player closes or 片单 changes.
  useEffect(() => {
    if (!detail) return;
    let cancelled = false;
    Promise.all([
      call<Page<WatchHistory>>('history_list', { page: 1, pageSize: 200 }).catch(() => null),
      call<Page<Favorite>>('favorite_list', { targetType: 'vod', page: 1, pageSize: 500 }).catch(() => null),
    ])
      .then(([hp, fp]) => {
        if (cancelled) return;
        if (hp) setHistAll(hp.items);
        if (fp) setFavs(fp.items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [libraryVersion, detail]);

  const hist = useMemo(() => {
    if (!detail) return null;
    return (
      histAll.find((x) => x.item.site_id === detail.item.site_id && x.item.key === detail.item.key) ?? null
    );
  }, [histAll, detail]);

  const lines = detail?.lines ?? [];
  const safeLine = Math.max(0, Math.min(selectedLine, Math.max(0, lines.length - 1)));
  const line = lines[safeLine] ?? null;
  const episodes = line?.episodes ?? [];

  const rangeCount = Math.max(1, Math.ceil(episodes.length / EP_CHUNK));
  const safeRange = Math.max(0, Math.min(epRange, rangeCount - 1));
  const ranges = useMemo(() => {
    const out: Array<{ index: number; start: number; end: number }> = [];
    for (let i = 0; i < rangeCount; i++) {
      out.push({ index: i, start: i * EP_CHUNK + 1, end: Math.min(episodes.length, (i + 1) * EP_CHUNK) });
    }
    return out;
  }, [rangeCount, episodes.length]);
  const visibleEpisodes = useMemo(
    () =>
      episodes
        .map((ep, ei) => ({ ep, ei }))
        .slice(safeRange * EP_CHUNK, safeRange * EP_CHUNK + EP_CHUNK),
    [episodes, safeRange],
  );

  const initialPos = (li: number, ei: number): number => {
    if (!hist) return 0;
    if (hist.line_index !== li || hist.episode_index !== ei) return 0;
    if (!(hist.position_sec > 0)) return 0;
    if (isFinished(hist.position_sec, hist.duration_sec)) return 0;
    return hist.position_sec;
  };

  const play = (li: number, ei: number) => {
    const d = detailRef.current;
    if (!d) return;
    const l = d.lines[li];
    if (!l || !l.episodes[ei]) return;
    patchTitleMemory(d.item, {
      source: sourceMemoryOf(d.item),
      lineIndex: li,
      lineName: l.name,
    });
    openPlayer({
      kind: 'vod',
      item: d.item,
      lineIndex: li,
      episodeIndex: ei,
      startPosition: initialPos(li, ei),
      detail: d,
      altSources: toAltRefs(poolRef.current, d.item.site_id, d.item.key),
    });
  };

  const switchLine = (i: number) => {
    if (!detail || i === safeLine) return;
    const nextLine = detail.lines[i];
    if (!nextLine) return;
    const nextEps = nextLine.episodes.length;
    const nextEi = nextEps > 0 ? Math.min(selectedEpisode, nextEps - 1) : 0;
    setSelectedLine(i);
    setSelectedEpisode(nextEi);
    setEpRange(Math.floor(nextEi / EP_CHUNK));
    patchTitleMemory(detail.item, {
      source: sourceMemoryOf(detail.item),
      lineIndex: i,
      lineName: nextLine.name,
    });
    toast(`已切换到线路：${nextLine.name || `线路 ${i + 1}`}`, 'info');
  };

  const switchSource = async (entry: SourceEntry) => {
    const d = detailRef.current;
    if (!d || switchingRef.current) return;
    if (entry.key === sourceKey(d.item.site_id, d.item.key)) return;
    // Cancel any pending background work from the load effect (remembered-source restore
    // / selection refine) so it cannot overwrite the user's explicit source choice.
    const seq = (loadSeqRef.current += 1);
    const prevRid = activeRidRef.current;
    if (prevRid) {
      activeRidRef.current = null;
      call('vod_detail_cancel', { requestId: prevRid }).catch(() => {});
    }
    const rid = nextDetailRid('detail-switch');
    activeRidRef.current = rid;
    switchingRef.current = true;
    setSwitchingTo(entry.key);
    setPool((prev) => prev.map((e) => (e.key === entry.key ? { ...e, status: 'loading' } : e)));
    try {
      const d2 = await call<Detail>('vod_detail', {
        siteId: entry.siteId,
        itemKey: entry.itemKey,
        requestId: rid,
        priority: 0,
      });
      if (seq !== loadSeqRef.current) return;
      const nextPool = mergeSourcePool(poolRef.current, d2.item, d2.lines, true);
      setDetail(d2);
      setPool(nextPool);
      setDescExpanded(false);
      const h =
        histAllRef.current.find(
          (x) => x.item.site_id === d2.item.site_id && x.item.key === d2.item.key,
        ) ?? null;
      const sel = pickInitialSelection(d2, readTitleMemory(d2.item), h);
      setSelectedLine(sel.li);
      setSelectedEpisode(sel.ei);
      setEpRange(Math.floor(sel.ei / EP_CHUNK));
      patchTitleMemory(d2.item, {
        source: sourceMemoryOf(d2.item),
        lineIndex: sel.li,
        lineName: d2.lines[sel.li]?.name,
      });
      toast(`已切换到来源：${d2.item.site_name || d2.item.site_key}`, 'success');
    } catch (e) {
      if (seq !== loadSeqRef.current) return;
      setPool((prev) => prev.map((x) => (x.key === entry.key ? { ...x, status: 'error' } : x)));
      toast(
        `切换到来源「${entry.siteName}」失败：${errorMessage(e)}，已保留当前来源`,
        'error',
      );
    } finally {
      if (activeRidRef.current === rid) activeRidRef.current = null;
      if (seq === loadSeqRef.current) {
        switchingRef.current = false;
        setSwitchingTo(null);
      }
    }
  };

  // ----- 片单 (favorites) -----
  const matchedFav = useMemo(() => {
    if (!detail && !item) return null;
    return (
      favs.find(
        (f) =>
          f.target_type === 'vod' &&
          pool.some((e) => e.siteId === f.site_id && e.itemKey === f.item_key),
      ) ?? null
    );
  }, [favs, pool, detail, item]);
  const favorited = Boolean(matchedFav);

  const toggleFavorite = async () => {
    if (!item || !detail || favBusy) return;
    setFavBusy(true);
    try {
      const src = matchedFav
        ? {
            itemKey: matchedFav.item_key,
            title: matchedFav.title,
            coverUrl: matchedFav.cover_url,
            siteKey: matchedFav.site_key,
            siteId: matchedFav.site_id,
            sourceId: matchedFav.source_id,
            subtitle: matchedFav.subtitle,
          }
        : {
            itemKey: item.key,
            title: item.title,
            coverUrl: item.cover_url,
            siteKey: item.site_key,
            siteId: item.site_id,
            sourceId: item.source_id,
            subtitle: item.remarks,
          };
      const res = await call<{ favorited: boolean; favorite?: Favorite }>('favorite_toggle', {
        targetType: 'vod',
        ...src,
      });
      if (res.favorited) {
        if (res.favorite) {
          const fav = res.favorite;
          setFavs((prev) => [
            ...prev.filter((f) => !(f.site_id === fav.site_id && f.item_key === fav.item_key && f.site_key === fav.site_key)),
            fav,
          ]);
        }
      } else {
        setFavs((prev) =>
          prev.filter((f) => {
            if (matchedFav) return f.id !== matchedFav.id;
            return !(f.target_type === 'vod' && f.site_id === src.siteId && f.item_key === src.itemKey && (f.site_key || '') === (src.siteKey || ''));
          }),
        );
      }
      bumpLibrary();
      toast(res.favorited ? '已加入片单' : '已移出片单', res.favorited ? 'success' : 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setFavBusy(false);
    }
  };

  const description = detail?.description || item?.description || '';
  const longDesc = description.length > 130 || description.split('\n').length > 3;
  const metaParts = item ? joinMeta([item.category, item.year, item.area, item.lang], ' · ') : '';
  const titleForAmbient = item?.title ?? itemKey;

  if (loading && !detail) {
    return (
      <div className="detail">
        <div className="detail-ambient">
          <div className={`detail-ambient-img ${tintClass(titleForAmbient)}`} />
          <div className="detail-scrim" />
        </div>
        <div className="detail-body">
          {seedItem ? (
            <div className="detail-top fade-in">
              <div className="detail-poster">
                <PosterMedia url={seedItem.cover_url} siteId={siteId} title={seedItem.title} />
              </div>
              <div className="detail-info">
                <h1 className="detail-title">{seedItem.title}</h1>
                <div className="detail-meta">
                  {metaParts && <span className="chip">{metaParts}</span>}
                  {seedItem.remarks && <span className="chip chip-accent">{seedItem.remarks}</span>}
                </div>
                <LoadingBlock label="正在加载播放线路…" />
              </div>
            </div>
          ) : (
            <LoadingBlock label="正在加载详情…" />
          )}
        </div>
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="detail">
        <div className="detail-ambient">
          <div className={`detail-ambient-img ${tintClass(titleForAmbient)}`} />
          <div className="detail-scrim" />
        </div>
        <div className="detail-body">
          <StateView
            kind="network"
            title="无法加载影片详情"
            description={error}
            actions={
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-focusable
                  data-autofocus
                  onClick={() => {
                    autoPlayedRef.current = false;
                    setReloadKey((k) => k + 1);
                  }}
                >
                  <RefreshCw size={16} />
                  重试
                </button>
                <button type="button" className="btn btn-soft" data-focusable onClick={back}>
                  <ArrowLeft size={16} />
                  返回
                </button>
              </>
            }
          />
        </div>
      </div>
    );
  }

  if (!detail || !item) return null;

  const activeSourceKey = sourceKey(detail.item.site_id, detail.item.key);
  const resumePos = initialPos(safeLine, selectedEpisode);
  const currentEp = episodes[selectedEpisode] ?? null;
  const histMatchesSel = Boolean(hist && hist.line_index === safeLine && hist.episode_index === selectedEpisode);
  const playLabel =
    resumePos > 0
      ? `继续播放 · ${formatTime(resumePos)}`
      : episodes.length > 1 && currentEp
        ? `播放 · ${episodeDisplayName(currentEp.name, selectedEpisode)}`
        : '播放';

  return (
    <div className="detail">
      <div className="detail-ambient">
        <div
          className={`detail-ambient-img${ambientSrc ? '' : ` ${tintClass(item.title)}`}`}
          style={ambientSrc ? { backgroundImage: `url(${JSON.stringify(ambientSrc)})` } : undefined}
        />
        <div className="detail-scrim" />
      </div>

      <div className="detail-body">
        <div className="detail-top">
          <div className="detail-poster">
            <PosterMedia url={item.cover_url} siteId={item.site_id} title={item.title} />
          </div>
          <div className="detail-info">
            <h1 className="detail-title">{item.title}</h1>
            <div className="detail-meta">
              {item.category && <span className="chip">{item.category}</span>}
              {item.year && <span className="chip">{item.year}</span>}
              {item.area && <span className="chip">{item.area}</span>}
              {item.lang && <span className="chip">{item.lang}</span>}
              {item.remarks && <span className="chip chip-accent">{item.remarks}</span>}
              <span className="chip chip-source" title="当前播放来源">
                <Server size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
                {item.site_name || item.site_key}
              </span>
              {pool.length > 1 && (
                <span className="chip">
                  {pool.length} 个来源
                </span>
              )}
            </div>

            {description && (
              <>
                <p className={`detail-desc${descExpanded ? ' expanded' : ''}`}>{description}</p>
                {longDesc && (
                  <button
                    type="button"
                    className="detail-desc-toggle"
                    data-focusable
                    onClick={() => setDescExpanded((v) => !v)}
                  >
                    {descExpanded ? (
                      <>
                        收起 <ChevronUp size={14} style={{ verticalAlign: -2 }} />
                      </>
                    ) : (
                      <>
                        展开全部 <ChevronDown size={14} style={{ verticalAlign: -2 }} />
                      </>
                    )}
                  </button>
                )}
              </>
            )}

            {(item.director || item.actor) && (
              <div className="detail-credits">
                {item.director && (
                  <div>
                    <b>导演：</b>
                    {item.director}
                  </div>
                )}
                {item.actor && (
                  <div>
                    <b>主演：</b>
                    {item.actor}
                  </div>
                )}
              </div>
            )}

            <div className="detail-actions">
              <button
                type="button"
                className="btn btn-primary btn-lg"
                data-focusable
                data-autofocus
                disabled={episodes.length === 0}
                onClick={() => play(safeLine, selectedEpisode)}
              >
                <Play size={19} fill="currentColor" />
                {playLabel}
              </button>
              <button
                type="button"
                className={`btn btn-soft btn-lg${favorited ? ' is-active' : ''}`}
                data-focusable
                disabled={favBusy}
                aria-pressed={favorited}
                onClick={() => void toggleFavorite()}
              >
                {favorited ? <BookmarkCheck size={18} /> : <BookmarkPlus size={18} />}
                {favorited ? '已在片单' : '加入片单'}
              </button>
              <button
                type="button"
                className="btn btn-soft btn-lg"
                data-focusable
                disabled={episodes.length === 0}
                onClick={() => setExtOpen(true)}
              >
                <AppWindow size={18} />
                外部播放
              </button>
            </div>
          </div>
        </div>

        {/* -------- 来源 Source -------- */}
        <section className="detail-section" aria-label="播放来源">
          <div className="detail-section-head">
            <h3>
              来源
              <small>
                {pool.length > 1
                  ? `${pool.length} 个可用来源 · 当前 ${detail.item.site_name || detail.item.site_key}`
                  : '当前作品只有 1 个可用来源'}
              </small>
            </h3>
          </div>
          <div className="src-list">
            {pool.map((e) => {
              const active = e.key === activeSourceKey;
              const busy = e.status === 'loading' || switchingTo === e.key;
              return (
                <button
                  key={e.key}
                  type="button"
                  className={`src-card${active ? ' is-active' : ''}${e.status === 'error' ? ' is-error' : ''}`}
                  data-focusable
                  aria-current={active ? 'true' : undefined}
                  disabled={active || busy}
                  onClick={() => void switchSource(e)}
                  title={active ? `当前来源：${e.siteName}` : `切换到来源：${e.siteName}`}
                >
                  <span className="src-card-icon">
                    {busy ? <span className="spinner sm" /> : e.status === 'error' ? <AlertTriangle size={16} /> : <Server size={16} />}
                  </span>
                  <span className="src-card-main">
                    <span className="src-card-name">
                      {e.siteName}
                      {active && <span className="src-now">当前</span>}
                    </span>
                    <span className="src-card-sub">
                      {e.sourceName ? `${e.sourceName} · ` : ''}
                      {busy
                        ? '正在加载线路…'
                        : e.status === 'error'
                          ? '加载失败 · 点击重试'
                          : e.lineCount !== undefined
                            ? `${e.lineCount} 条线路${e.episodeCount ? ` · ${e.episodeCount} 集` : ''}`
                            : '点击切换并加载线路'}
                    </span>
                  </span>
                  {active ? (
                    <Check size={17} className="src-card-check" />
                  ) : e.status === 'error' ? (
                    <RefreshCw size={15} className="src-card-arrow" />
                  ) : (
                    <ChevronRight size={16} className="src-card-arrow" />
                  )}
                </button>
              );
            })}
          </div>
          {pool.length <= 1 && <p className="detail-section-hint">暂无其它来源</p>}
        </section>

        {/* -------- 线路 Line -------- */}
        <section className="detail-section" aria-label="播放线路">
          <div className="detail-section-head">
            <h3>
              线路
              <small>
                {lines.length > 0
                  ? `${lines.length} 条线路 · 当前 ${line?.name || `线路 ${safeLine + 1}`}（${episodes.length} 集）`
                  : '暂无可播放线路'}
              </small>
            </h3>
            {hist && histMatchesSel && hist.position_sec > 0 && (
              <span className="chip">
                上次看到 {hist.episode_name || `第 ${hist.episode_index + 1} 集`} · {formatTime(hist.position_sec)}
              </span>
            )}
          </div>

          {loading && detail && episodes.length === 0 ? (
            <LoadingBlock label="正在刷新线路…" />
          ) : lines.length === 0 ? (
            <StateView
              kind="empty"
              compact
              title="暂无可播放线路"
              description="该来源没有返回可播放的线路。"
              actions={
                <button
                  type="button"
                  className="btn btn-soft"
                  data-focusable
                  onClick={() => setReloadKey((k) => k + 1)}
                >
                  <RefreshCw size={15} />
                  重新加载
                </button>
              }
            />
          ) : (
            <div className="line-tabs" role="tablist" aria-label="播放线路">
              {lines.map((l, i) => (
                <button
                  key={`${l.name}:${i}`}
                  type="button"
                  role="tab"
                  aria-selected={i === safeLine}
                  className={`line-tab${i === safeLine ? ' is-active' : ''}`}
                  data-focusable
                  onClick={() => switchLine(i)}
                >
                  {l.name || `线路 ${i + 1}`}
                  <small>{l.episodes.length} 集</small>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* -------- 集数 Episode -------- */}
        {lines.length > 0 && (
          <section className="detail-section" aria-label="选集">
            <div className="detail-section-head">
              <h3>
                集数
                <small>
                  {episodes.length > 0
                    ? `${episodes.length} 集${rangeCount > 1 ? ` · 第 ${ranges[safeRange]?.start}–${ranges[safeRange]?.end} 集` : ''}`
                    : '该线路没有剧集'}
                </small>
              </h3>
              {rangeCount > 1 && (
                <div className="ep-range-tabs" role="tablist" aria-label="集数分段">
                  {ranges.map((r) => (
                    <button
                      key={r.index}
                      type="button"
                      role="tab"
                      aria-selected={r.index === safeRange}
                      className={`ep-range-tab${r.index === safeRange ? ' is-active' : ''}`}
                      data-focusable
                      onClick={() => setEpRange(r.index)}
                    >
                      {r.start}–{r.end}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {episodes.length === 0 ? (
              <StateView kind="empty" compact title="该线路没有剧集" />
            ) : (
              <div className="episode-grid">
                {visibleEpisodes.map(({ ep, ei }) => {
                  const isCurrent = Boolean(
                    hist && hist.line_index === safeLine && hist.episode_index === ei,
                  );
                  const isActive = ei === selectedEpisode;
                  const done = Boolean(isCurrent && hist && isFinished(hist.position_sec, hist.duration_sec));
                  const pct =
                    isCurrent && hist && hist.duration_sec > 0 && !done
                      ? Math.round(progressRatio(hist.position_sec, hist.duration_sec) * 100)
                      : 0;
                  const label = episodeLabel(ep.name, ei);
                  const fullName = label.full || label.primary;
                  return (
                    <button
                      key={`${ep.name}:${ei}`}
                      type="button"
                      className={`episode-btn${isActive ? ' is-active' : ''}${isCurrent ? ' is-current' : ''}`}
                      data-focusable
                      title={
                        isCurrent && hist && hist.position_sec > 0 && !done
                          ? `${fullName} · 上次看到 ${formatTime(hist.position_sec)}`
                          : fullName
                      }
                      aria-label={`${fullName}${isCurrent ? '（上次观看）' : ''}`}
                      onClick={() => {
                        setSelectedEpisode(ei);
                        play(safeLine, ei);
                      }}
                    >
                      <span className="ep-main">{label.primary}</span>
                      {label.secondary && <span className="ep-sub">{label.secondary}</span>}
                      {done && <Check size={12} className="ep-done" />}
                      {pct > 0 && <i className="ep-bar" style={{ width: `${Math.max(4, Math.min(100, pct))}%` }} />}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {extOpen && (
        <ExternalLaunch
          item={item}
          lineIndex={safeLine}
          episodeIndex={selectedEpisode}
          episodeName={currentEp?.name}
          positionSec={resumePos}
          onLaunched={() => {
            bumpLibrary();
          }}
          onUseBuiltIn={() => {
            setExtOpen(false);
            play(safeLine, selectedEpisode);
          }}
          onClose={() => setExtOpen(false)}
        />
      )}
    </div>
  );
}
