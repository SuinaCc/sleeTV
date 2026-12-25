import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Clapperboard, Database, RefreshCw } from 'lucide-react';
import { Hero } from '../components/Hero';
import { PosterCard, WideCard } from '../components/Poster';
import { Shelf } from '../components/Shelf';
import { StateView } from '../components/ui';
import { ImportModal } from '../components/ImportModal';
import { call, errorMessage } from '../lib/ipc';
import {
  categoryKindOf,
  fetchCatalogPage,
  fetchCategories,
  fetchKindItems,
  isTopLevelCategory,
  itemDedupeKey,
  mergeMediaItems,
  yearOf,
} from '../lib/catalog';
import { formatTime, isFinished, progressRatio, timeAgo } from '../lib/format';
import { titleIdentity, readTitleMemory } from '../lib/playback';
import { useStore } from '../store';
import type { Category, CollectionKind, Favorite, MediaItem, Page, WatchHistory } from '../types';

interface CategoryShelf {
  category: Category;
  items: MediaItem[];
}

type KindItems = Record<CollectionKind, MediaItem[]>;

const EMPTY_KINDS: KindItems = { movie: [], series: [], anime: [], variety: [] };
const KINDS: CollectionKind[] = ['movie', 'series', 'anime', 'variety'];
const SHELF_LIMIT = 14;
const SHELF_PAGE_SIZE = 14;
const HERO_MAX = 8;

// Home aggregation is deliberately scoped: querying every enabled site (a large
// config can carry dozens) makes the first paint wait on dozens of serialized
// spider calls. We prioritize the active site + the fastest previously-good
// sites, stream shelves as each site answers, and snapshot the result so the
// next app launch paints instantly while refreshing in the background.
const HOME_CACHE_KEY = 'sleetv:home-cache:v1';
const HOME_STATS_KEY = 'sleetv:home-site-stats:v1';
const HOME_SITE_LIMIT = 8;
const HOME_SITE_CONCURRENCY = 8;
const HOME_SITE_TIMEOUT_MS = 9000;

interface HomeSnapshot {
  signature: string;
  at: number;
  kindItems: KindItems;
  genericShelves: CategoryShelf[];
}

interface SiteStat {
  ok: boolean;
  ms: number;
  at: number;
}

function readStorage<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable/full: cache is best-effort */
  }
}

function normalizeKindItems(raw: Partial<KindItems> | undefined | null): KindItems {
  const pick = (v: unknown): MediaItem[] => (Array.isArray(v) ? (v as MediaItem[]).filter((it) => it && it.key && it.title) : []);
  if (!raw || typeof raw !== 'object') return EMPTY_KINDS;
  return {
    movie: pick(raw.movie),
    series: pick(raw.series),
    anime: pick(raw.anime),
    variety: pick(raw.variety),
  };
}

function kindsHaveContent(k: KindItems): boolean {
  return KINDS.some((kind) => k[kind].length > 0);
}

function loadHomeSnapshot(signature: string): HomeSnapshot | null {
  if (!signature) return null;
  const snap = readStorage<HomeSnapshot>(HOME_CACHE_KEY);
  if (!snap || snap.signature !== signature) return null;
  const kindItems = normalizeKindItems(snap.kindItems);
  const genericShelves = Array.isArray(snap.genericShelves)
    ? snap.genericShelves.filter((s) => s && s.category && Array.isArray(s.items))
    : [];
  if (!kindsHaveContent(kindItems) && genericShelves.length === 0) return null;
  return { signature, at: Number(snap.at) || 0, kindItems, genericShelves };
}

function saveHomeSnapshot(signature: string, kindItems: KindItems, genericShelves: CategoryShelf[]): void {
  if (!kindsHaveContent(kindItems) && genericShelves.length === 0) return;
  const snap: HomeSnapshot = { signature, at: Date.now(), kindItems, genericShelves };
  writeStorage(HOME_CACHE_KEY, snap);
}

function readSiteStats(): Record<string, SiteStat> {
  const raw = readStorage<Record<string, SiteStat>>(HOME_STATS_KEY);
  return raw && typeof raw === 'object' ? raw : {};
}

function writeSiteStat(stats: Record<string, SiteStat>, siteId: number, ok: boolean, ms: number): void {
  const now = Date.now();
  stats[String(siteId)] = { ok, ms: Math.max(0, Math.round(ms)), at: now };
  // Keep the map small.
  const keys = Object.keys(stats);
  if (keys.length > 120) {
    keys.sort((a, b) => (stats[a]?.at ?? 0) - (stats[b]?.at ?? 0));
    for (const k of keys.slice(0, keys.length - 100)) delete stats[k];
  }
  writeStorage(HOME_STATS_KEY, stats);
}

interface SiteLoadResult {
  siteId: number;
  cats: Category[] | null;
  perKind: Array<{ k: CollectionKind; items: MediaItem[] }>;
  failed: boolean;
  ms: number;
  message?: string;
}

function favoriteToItem(f: Favorite, siteName?: string): MediaItem {
  return {
    key: f.item_key,
    site_id: f.site_id,
    site_key: f.site_key,
    site_name: siteName || f.site_key,
    source_id: f.source_id,
    source_name: '',
    title: f.title,
    year: '',
    cover_url: f.cover_url,
    backdrop_url: '',
    category: '',
    category_id: '',
    remarks: f.subtitle,
    area: '',
    lang: '',
    actor: '',
    director: '',
    description: '',
    alt_sources: [],
  };
}

function byYearDesc(list: MediaItem[]): MediaItem[] {
  return list.slice().sort((a, b) => (Number(yearOf(b)) || 0) - (Number(yearOf(a)) || 0));
}

function HomeSkeleton() {
  return (
    <>
      <div className="hero" style={{ overflow: 'hidden' }} aria-hidden="true">
        <div className="skeleton" style={{ position: 'absolute', inset: 0, borderRadius: 0 }} />
      </div>
      {[0, 1].map((row) => (
        <div key={row} className="shelf" aria-hidden="true">
          <div className="shelf-head">
            <div className="skeleton" style={{ width: 140, height: 22, borderRadius: 8 }} />
          </div>
          <div className="shelf-track" style={{ overflow: 'hidden' }}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} style={{ flex: 'none', width: 176 }}>
                <div className="skeleton" style={{ aspectRatio: '2 / 3', borderRadius: 14 }} />
                <div className="skeleton skeleton-line" style={{ marginTop: 10 }} />
                <div className="skeleton skeleton-line short" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

export function Home() {
  const {
    activeSite,
    enabledSites,
    sources,
    sites: allSites,
    navigate,
    openPlayer,
    catalogVersion,
    libraryVersion,
    refreshMeta,
    bumpLibrary,
    toast,
  } = useStore();

  const availableSites = useMemo(() => enabledSites.filter((s) => s.available), [enabledSites]);
  const siteSignature = useMemo(() => availableSites.map((s) => s.id).join(','), [availableSites]);

  // Paint the last aggregation immediately, then refresh quietly in the background.
  const initialSnapRef = useRef<HomeSnapshot | null>(null);
  const initDoneRef = useRef(false);
  if (!initDoneRef.current) {
    initDoneRef.current = true;
    initialSnapRef.current = loadHomeSnapshot(siteSignature);
  }
  const hydratedSigRef = useRef(initialSnapRef.current ? siteSignature : '');

  const [loading, setLoading] = useState(() => !initialSnapRef.current);
  const [error, setError] = useState<string | null>(null);
  const [kindItems, setKindItems] = useState<KindItems>(() => initialSnapRef.current?.kindItems ?? EMPTY_KINDS);
  const [genericShelves, setGenericShelves] = useState<CategoryShelf[]>(
    () => initialSnapRef.current?.genericShelves ?? [],
  );
  const [history, setHistory] = useState<WatchHistory[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const reqRef = useRef(0);
  const libraryReqRef = useRef(0);
  const favBusyRef = useRef(false);
  const contentRef = useRef(false);
  const genericRef = useRef<CategoryShelf[]>(initialSnapRef.current?.genericShelves ?? []);
  genericRef.current = genericShelves;

  // ----- catalog aggregation (cross-source, content-first) -----
  const loadCatalog = useCallback(async () => {
    const req = ++reqRef.current;
    if (availableSites.length === 0) {
      setLoading(false);
      setKindItems(EMPTY_KINDS);
      setGenericShelves([]);
      setError(null);
      return;
    }

    let cached = false;
    if (hydratedSigRef.current !== siteSignature) {
      hydratedSigRef.current = siteSignature;
      const snap = loadHomeSnapshot(siteSignature);
      if (snap) {
        cached = true;
        setKindItems(snap.kindItems);
        setGenericShelves(snap.genericShelves);
        setError(null);
        setLoading(false);
      }
    }
    const hadContent = contentRef.current || cached;
    if (!hadContent) setLoading(true);
    setError(null);
    const hadCachedContent = hadContent;

    const stats = readSiteStats();
    const activeId = activeSite && availableSites.some((s) => s.id === activeSite.id) ? activeSite.id : null;
    const active = activeId !== null ? availableSites.find((s) => s.id === activeId) ?? null : null;
    const knownGood = availableSites
      .filter((s) => s.id !== activeId && stats[String(s.id)]?.ok)
      .sort((a, b) => (stats[String(a.id)]?.ms ?? 0) - (stats[String(b.id)]?.ms ?? 0));
    const untried = availableSites.filter((s) => s.id !== activeId && !stats[String(s.id)]);
    const knownBad = availableSites.filter((s) => s.id !== activeId && stats[String(s.id)] && !stats[String(s.id)].ok);
    const orderedSites = [...(active ? [active] : []), ...knownGood, ...untried, ...knownBad].slice(0, HOME_SITE_LIMIT);

    const acc: Record<CollectionKind, MediaItem[]> = { movie: [], series: [], anime: [], variety: [] };
    let genericShelvesOut: CategoryShelf[] = genericRef.current;
    let genericStarted = false;
    let attempted = 0;
    let failedCount = 0;
    let firstErrorMessage = '';
    let anyContent = hadCachedContent;

    const publish = () => {
      if (req !== reqRef.current) return;
      const nextKinds: KindItems = {
        movie: mergeMediaItems(acc.movie),
        series: mergeMediaItems(acc.series),
        anime: mergeMediaItems(acc.anime),
        variety: mergeMediaItems(acc.variety),
      };
      const hasAny = kindsHaveContent(nextKinds) || genericShelvesOut.length > 0;
      if (!hasAny && hadCachedContent) {
        // Keep the cached shelves on screen while the refresh is still empty/failing.
        return;
      }
      if (hasAny) anyContent = true;
      setKindItems(nextKinds);
      setLoading(false);
      saveHomeSnapshot(siteSignature, nextKinds, genericShelvesOut);
      if (hasAny) setError(null);
    };

    const tryStartGeneric = (siteId: number, cats: Category[]) => {
      if (genericStarted || req !== reqRef.current) return;
      const genericCats = cats
        .filter((c) => c.name.trim() && categoryKindOf(c.name) === null && isTopLevelCategory(c, cats))
        .slice(0, 2);
      if (genericCats.length === 0) return;
      genericStarted = true;
      void Promise.all(
        genericCats.map(async (c): Promise<CategoryShelf> => {
          try {
            const p = await fetchCatalogPage(siteId, c.id, 1, SHELF_PAGE_SIZE);
            return { category: c, items: p.items.filter((it) => !it.is_folder) };
          } catch {
            return { category: c, items: [] as MediaItem[] };
          }
        }),
      ).then((pages) => {
        if (req !== reqRef.current) return;
        genericShelvesOut = pages.filter((g) => g.items.length > 0);
        if (genericShelvesOut.length > 0) {
          setGenericShelves(genericShelvesOut);
          setLoading(false);
        }
        publish();
      });
    };

    const loadSite = async (site: (typeof availableSites)[number]): Promise<SiteLoadResult> => {
      const t0 = performance.now();
      try {
        const cats = await fetchCategories(site.id);
        const perKind = await Promise.all(
          KINDS.map(async (k) => {
            try {
              const res = await fetchKindItems(site.id, cats, k, SHELF_PAGE_SIZE, 1);
              return { k, items: res.items };
            } catch {
              return { k, items: [] as MediaItem[] };
            }
          }),
        );
        const ms = performance.now() - t0;
        writeSiteStat(stats, site.id, ms <= HOME_SITE_TIMEOUT_MS, ms);
        return { siteId: site.id, cats, perKind, failed: false, ms };
      } catch (e) {
        const ms = performance.now() - t0;
        writeSiteStat(stats, site.id, false, ms);
        return { siteId: site.id, cats: null, perKind: [], failed: true, ms, message: errorMessage(e) };
      }
    };

    const raceSite = (site: (typeof availableSites)[number]): Promise<SiteLoadResult> =>
      new Promise((resolve) => {
        let settled = false;
        const timer = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          writeSiteStat(stats, site.id, false, HOME_SITE_TIMEOUT_MS);
          resolve({
            siteId: site.id,
            cats: null,
            perKind: [],
            failed: true,
            ms: HOME_SITE_TIMEOUT_MS,
            message: '加载超时',
          });
        }, HOME_SITE_TIMEOUT_MS);
        void loadSite(site).then((res) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve(res);
        });
      });

    try {
      const total = orderedSites.length;
      let cursor = 0;
      const worker = async () => {
        while (true) {
          if (req !== reqRef.current) return;
          const idx = cursor++;
          if (idx >= total) return;
          const res = await raceSite(orderedSites[idx]);
          if (req !== reqRef.current) return;
          attempted += 1;
          if (res.failed) {
            failedCount += 1;
            if (!firstErrorMessage) firstErrorMessage = res.message || '站点加载失败';
          } else {
            for (const pk of res.perKind) acc[pk.k].push(...pk.items);
            if (res.cats) tryStartGeneric(res.siteId, res.cats);
            publish();
          }
          if (attempted === total) {
            if (failedCount === total && !anyContent) {
              setKindItems(EMPTY_KINDS);
              setGenericShelves([]);
              setError(firstErrorMessage || '所有来源都加载失败');
            }
          }
        }
      };
      await Promise.all(
        Array.from({ length: Math.min(HOME_SITE_CONCURRENCY, Math.max(1, total)) }, () => worker()),
      );
      if (req !== reqRef.current) return;
      if (failedCount === total && !anyContent) {
        setKindItems(EMPTY_KINDS);
        setGenericShelves([]);
        setError(firstErrorMessage || '所有来源都加载失败');
      }
    } catch (e) {
      if (req !== reqRef.current) return;
      if (!hadCachedContent) {
        setError(errorMessage(e));
        setKindItems(EMPTY_KINDS);
        setGenericShelves([]);
      }
    } finally {
      if (req === reqRef.current) setLoading(false);
    }
  }, [availableSites, activeSite, siteSignature]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog, catalogVersion, reloadKey]);

  // ----- library (history / favorites) -----
  const loadLibrary = useCallback(async () => {
    const req = ++libraryReqRef.current;
    try {
      const [hist, favs] = await Promise.all([
        call<Page<WatchHistory>>('history_list', { page: 1, pageSize: 60 }).catch(() => null),
        call<Page<Favorite>>('favorite_list', { targetType: 'vod', page: 1, pageSize: 200 }).catch(() => null),
      ]);
      if (req !== libraryReqRef.current) return;
      if (hist) setHistory(hist.items ?? []);
      if (favs) setFavorites(favs.items ?? []);
    } catch {
      /* library sections are optional on the home page */
    }
  }, []);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary, libraryVersion]);

  // ----- derived lists -----
  const sortedKinds = useMemo(
    () => ({
      movie: byYearDesc(kindItems.movie),
      series: byYearDesc(kindItems.series),
      anime: byYearDesc(kindItems.anime),
      variety: byYearDesc(kindItems.variety),
    }),
    [kindItems],
  );

  const heroItems = useMemo(() => {
    const out: MediaItem[] = [];
    const seen = new Set<string>();
    const add = (it: MediaItem) => {
      if (out.length >= HERO_MAX) return;
      const k = itemDedupeKey(it);
      if (seen.has(k)) return;
      seen.add(k);
      out.push(it);
    };
    for (let i = 0; i < 2; i++) {
      for (const k of KINDS) {
        const it = sortedKinds[k][i];
        if (it) add(it);
      }
    }
    for (const shelf of genericShelves) {
      for (const it of shelf.items) add(it);
    }
    return out;
  }, [sortedKinds, genericShelves]);

  const discovery = useMemo(() => {
    const out: MediaItem[] = [];
    const seen = new Set<string>();
    const ptr: Record<CollectionKind, number> = { movie: 0, series: 0, anime: 0, variety: 0 };
    let progressed = true;
    while (progressed && out.length < SHELF_LIMIT) {
      progressed = false;
      for (const k of KINDS) {
        const list = sortedKinds[k];
        while (ptr[k] < list.length) {
          const it = list[ptr[k]++];
          const key = itemDedupeKey(it);
          if (seen.has(key)) continue;
          seen.add(key);
          out.push(it);
          progressed = true;
          break;
        }
        if (out.length >= SHELF_LIMIT) break;
      }
    }
    return out;
  }, [sortedKinds]);

  const recent = useMemo(() => {
    const all: MediaItem[] = [];
    for (const k of KINDS) all.push(...kindItems[k]);
    for (const shelf of genericShelves) all.push(...shelf.items);
    const seen = new Set<string>();
    const merged: MediaItem[] = [];
    for (const it of byYearDesc(all)) {
      const key = itemDedupeKey(it);
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(it);
      if (merged.length >= SHELF_LIMIT) break;
    }
    return merged;
  }, [kindItems, genericShelves]);

  // 接着看: one card per work (merged across sources by title+year), newest first.
  const continueList = useMemo(() => {
    const seen = new Set<string>();
    const out: WatchHistory[] = [];
    for (const h of history) {
      const key = titleIdentity(h.item);
      if (seen.has(key)) continue;
      seen.add(key);
      if (isFinished(h.position_sec, h.duration_sec)) continue;
      if (!(h.position_sec > 1)) continue;
      out.push(h);
      if (out.length >= 12) break;
    }
    return out;
  }, [history]);

  // ----- favorites -----
  const favoriteMatch = useCallback(
    (it: MediaItem): Favorite | undefined =>
      favorites.find(
        (f) =>
          (f.site_id === it.site_id && f.item_key === it.key) ||
          (it.alt_sources ?? []).some((r) => r.site_id === f.site_id && r.item_key === f.item_key),
      ),
    [favorites],
  );

  const toggleFavorite = useCallback(
    async (it: MediaItem) => {
      if (favBusyRef.current) return;
      favBusyRef.current = true;
      const existing = favoriteMatch(it);
      try {
        const res = await call<{ favorited: boolean; favorite?: Favorite }>('favorite_toggle', {
          targetType: 'vod',
          itemKey: existing ? existing.item_key : it.key,
          title: existing ? existing.title : it.title,
          coverUrl: existing ? existing.cover_url : it.cover_url,
          siteKey: existing ? existing.site_key : it.site_key,
          siteId: existing ? existing.site_id : it.site_id,
          sourceId: existing ? existing.source_id : it.source_id,
          subtitle: existing ? existing.subtitle : it.remarks,
        });
        if (existing && !res.favorited) {
          setFavorites((prev) => prev.filter((f) => f.id !== existing.id));
          toast('已移出片单', 'info');
        } else if (res.favorited) {
          const fav = res.favorite;
          if (fav) setFavorites((prev) => [fav, ...prev.filter((f) => f.id !== fav.id)]);
          toast('已加入片单', 'success');
        }
        bumpLibrary();
      } catch (e) {
        toast(errorMessage(e), 'error');
      } finally {
        favBusyRef.current = false;
      }
    },
    [favoriteMatch, bumpLibrary, toast],
  );

  // ----- navigation / playback actions -----
  const openDetail = useCallback(
    (item: MediaItem) => {
      navigate({ name: 'detail', siteId: item.site_id, itemKey: item.key, item });
    },
    [navigate],
  );

  const playItem = useCallback(
    (item: MediaItem) => {
      // Prefer resuming the work at its last playable position/source.
      const id = titleIdentity(item);
      const resumable = history.find(
        (h) =>
          titleIdentity(h.item) === id &&
          h.available !== false &&
          h.position_sec > 1 &&
          !isFinished(h.position_sec, h.duration_sec),
      );
      if (resumable) {
        openPlayer({
          kind: 'vod',
          item: resumable.item,
          lineIndex: resumable.line_index,
          episodeIndex: resumable.episode_index,
          startPosition: resumable.position_sec,
          skipResumePrompt: true,
        });
        return;
      }
      const mem = readTitleMemory(item);
      openPlayer({
        kind: 'vod',
        item,
        lineIndex: mem?.lineIndex ?? 0,
        episodeIndex: 0,
        startPosition: 0,
      });
    },
    [history, openPlayer],
  );

  const openHistoryCard = useCallback(
    (h: WatchHistory) => {
      if (h.available === false) {
        toast(`「${h.item.title}」的原来源暂不可用，已为你搜索其他可用来源`, 'info');
        navigate({ name: 'search', keyword: h.item.title });
        return;
      }
      openPlayer({
        kind: 'vod',
        item: h.item,
        lineIndex: h.line_index,
        episodeIndex: h.episode_index,
        startPosition: h.position_sec,
        skipResumePrompt: true,
      });
    },
    [navigate, openPlayer, toast],
  );

  const siteNameByKey = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of allSites) m.set(s.key, s.name);
    return m;
  }, [allSites]);

  // ----- empty states -----
  if (!sources.length) {
    return (
      <div className="page">
        <div className="welcome fade-in">
          <div className="welcome-icon">
            <Clapperboard size={30} />
          </div>
          <h2>欢迎使用 SleeTV</h2>
          <p>
            SleeTV 不内置任何内容源或示例内容。导入一份 JSON 配置后，就能在这里看到精选推荐、继续观看、电影、剧集、动漫与片单。
          </p>
          <div className="row" style={{ gap: 10, marginTop: 8 }}>
            <button type="button" className="btn btn-primary btn-lg" data-focusable data-autofocus onClick={() => setImportOpen(true)}>
              <Database size={18} />
              导入配置源
            </button>
            <button type="button" className="btn btn-soft btn-lg" data-focusable onClick={() => navigate({ name: 'sources' })}>
              打开配置源管理
            </button>
          </div>
        </div>
        {importOpen && (
          <ImportModal
            onClose={() => setImportOpen(false)}
            onImported={() => {
              void refreshMeta();
            }}
          />
        )}
      </div>
    );
  }

  if (enabledSites.length === 0) {
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1 className="page-title">现在观看</h1>
            <div className="page-sub">当前配置源没有启用的站点</div>
          </div>
        </div>
        <StateView
          kind="source-invalid"
          title="没有可用站点"
          description="请在「配置源」中启用至少一个站点，或刷新配置源后重试。"
          actions={
            <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => navigate({ name: 'sources' })}>
              前往配置源
            </button>
          }
        />
      </div>
    );
  }

  const hasContent = heroItems.length > 0;
  contentRef.current = hasContent;
  const historyAvailable = continueList.length > 0;
  const favAvailable = favorites.length > 0;
  const noneAvailable = availableSites.length === 0;
  const shelfMovies = sortedKinds.movie.slice(0, SHELF_LIMIT);
  const shelfSeries = sortedKinds.series.slice(0, SHELF_LIMIT);
  const shelfAnime = sortedKinds.anime.slice(0, SHELF_LIMIT);
  const shelfVariety = sortedKinds.variety.slice(0, SHELF_LIMIT);
  const favShelf = favorites.slice(0, SHELF_LIMIT);

  return (
    <div className="page">
      {noneAvailable ? (
        <StateView
          kind="source-invalid"
          title="已启用的站点在桌面端不可用"
          description={
            activeSite?.unavailable_reason ||
            '这些站点依赖 Android 专有扩展（Spider / 插件），SleeTV 不会加载或执行此类扩展。可以到配置源启用其他站点。'
          }
          actions={
            <>
              <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => navigate({ name: 'sources' })}>
                检查站点配置
              </button>
              <button type="button" className="btn btn-soft" data-focusable onClick={() => navigate({ name: 'live' })}>
                查看直播源
              </button>
            </>
          }
        />
      ) : (
        <>
          {hasContent ? (
            <Hero
              items={heroItems}
              onPlay={playItem}
              onDetails={openDetail}
              isFavorited={(it) => Boolean(favoriteMatch(it))}
              onToggleFavorite={(it) => void toggleFavorite(it)}
            />
          ) : loading ? (
            <HomeSkeleton />
          ) : error ? (
            <StateView
              kind="network"
              title="无法加载内容"
              description={error}
              actions={
                <>
                  <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => setReloadKey((k) => k + 1)}>
                    <RefreshCw size={16} />
                    重试
                  </button>
                  <button type="button" className="btn btn-soft" data-focusable onClick={() => navigate({ name: 'sources' })}>
                    检查站点配置
                  </button>
                </>
              }
            />
          ) : (
            <div className="welcome fade-in" style={{ marginTop: 24 }}>
              <div className="welcome-icon">
                <Clapperboard size={30} />
              </div>
              <h2>暂无可展示的内容</h2>
              <p>站点没有返回可展示的内容。</p>
              <div className="row" style={{ gap: 10, marginTop: 8 }}>
                <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => setReloadKey((k) => k + 1)}>
                  <RefreshCw size={16} />
                  重新加载
                </button>
                {availableSites[0] && (
                  <button type="button" className="btn btn-soft" data-focusable onClick={() => navigate({ name: 'browse', siteId: availableSites[0].id })}>
                    按站点分类浏览
                  </button>
                )}
              </div>
            </div>
          )}

          {historyAvailable && (
            <Shelf title="接着看">
              {continueList.map((h, i) => {
                const unavailable = h.available === false;
                const ratio = progressRatio(h.position_sec, h.duration_sec);
                const ep = h.episode_name || (h.line_name ? h.line_name : '继续播放');
                const timePart =
                  h.duration_sec > 0
                    ? `${formatTime(h.position_sec)} / ${formatTime(h.duration_sec)}`
                    : formatTime(h.position_sec);
                const sourceLabel = h.item.site_name || siteNameByKey.get(h.item.site_key) || h.line_name;
                return (
                  <WideCard
                    key={`${h.id}:${h.item.site_id}:${h.item.key}`}
                    item={h.item}
                    episodeLabel={ep}
                    timeLabel={unavailable ? '原来源当前不可用' : `${timePart} · ${timeAgo(h.updated_at)}`}
                    subLabel={[sourceLabel, h.line_name && h.line_name !== ep ? h.line_name : '', timeAgo(h.updated_at)]
                      .filter(Boolean)
                      .join(' · ')}
                    progress={ratio}
                    unavailable={unavailable}
                    autoFocus={i === 0}
                    onOpen={() => openHistoryCard(h)}
                  />
                );
              })}
            </Shelf>
          )}

          {discovery.length > 0 && (
            <Shelf title="为你发现">
              {discovery.map((it) => (
                <PosterCard
                  key={`${it.site_id}:${it.key}`}
                  item={it}
                  onOpen={openDetail}
                  autoFocus={!historyAvailable && !favAvailable && it === discovery[0]}
                />
              ))}
            </Shelf>
          )}

          {shelfMovies.length > 0 && (
            <Shelf
              title="热门电影"
              subtitle={`${shelfMovies.length} 部`}
              actionLabel="查看全部"
              onAction={() => navigate({ name: 'collection', kind: 'movie' })}
            >
              {shelfMovies.map((it) => (
                <PosterCard key={`${it.site_id}:${it.key}`} item={it} onOpen={openDetail} />
              ))}
            </Shelf>
          )}

          {shelfSeries.length > 0 && (
            <Shelf
              title="热门剧集"
              subtitle={`${shelfSeries.length} 部`}
              actionLabel="查看全部"
              onAction={() => navigate({ name: 'collection', kind: 'series' })}
            >
              {shelfSeries.map((it) => (
                <PosterCard key={`${it.site_id}:${it.key}`} item={it} onOpen={openDetail} />
              ))}
            </Shelf>
          )}

          {shelfAnime.length > 0 && (
            <Shelf
              title="热门动漫"
              subtitle={`${shelfAnime.length} 部`}
              actionLabel="查看全部"
              onAction={() => navigate({ name: 'collection', kind: 'anime' })}
            >
              {shelfAnime.map((it) => (
                <PosterCard key={`${it.site_id}:${it.key}`} item={it} onOpen={openDetail} />
              ))}
            </Shelf>
          )}

          {shelfVariety.length > 0 && (
            <Shelf
              title="热门综艺"
              subtitle={`${shelfVariety.length} 部`}
              actionLabel="查看全部"
              onAction={() => navigate({ name: 'collection', kind: 'variety' })}
            >
              {shelfVariety.map((it) => (
                <PosterCard key={`${it.site_id}:${it.key}`} item={it} onOpen={openDetail} />
              ))}
            </Shelf>
          )}

          {recent.length > 0 && (
            <Shelf title="最近更新">
              {recent.map((it) => (
                <PosterCard key={`${it.site_id}:${it.key}`} item={it} onOpen={openDetail} />
              ))}
            </Shelf>
          )}

          {favAvailable && (
            <Shelf
              title="我的片单"
              subtitle={`${favorites.length} 部收藏`}
              actionLabel="查看全部"
              onAction={() => navigate({ name: 'favorites', tab: 'vod' })}
            >
              {favShelf.map((f) => {
                const item = favoriteToItem(f, siteNameByKey.get(f.site_key));
                return (
                  <PosterCard
                    key={f.id}
                    item={item}
                    showSource
                    onOpen={() => navigate({ name: 'detail', siteId: f.site_id, itemKey: f.item_key })}
                  />
                );
              })}
            </Shelf>
          )}

          {genericShelves.map((s) => (
            <Shelf
              key={s.category.id}
              title={s.category.name}
              actionLabel="查看全部"
              onAction={() =>
                navigate({
                  name: 'browse',
                  siteId: availableSites[0]?.id ?? activeSite?.id ?? 0,
                  categoryId: s.category.id,
                  categoryName: s.category.name,
                })
              }
            >
              {s.items.map((it) => (
                <PosterCard key={`${it.site_id}:${it.key}`} item={it} onOpen={openDetail} />
              ))}
            </Shelf>
          ))}

          {(hasContent || historyAvailable || favAvailable) && (
            <div className="row" style={{ justifyContent: 'center', marginTop: 18, gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                data-focusable
                onClick={() => setReloadKey((k) => k + 1)}
                title="重新加载首页内容"
              >
                <RefreshCw size={13} />
                刷新
              </button>
              {availableSites[0] && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  data-focusable
                  onClick={() => navigate({ name: 'browse', siteId: availableSites[0].id })}
                >
                  按站点分类浏览
                  <ArrowRight size={13} />
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
