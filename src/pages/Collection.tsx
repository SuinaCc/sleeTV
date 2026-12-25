import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Database,
  LayoutGrid,
  List,
  RefreshCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { PosterCard, PosterMedia } from '../components/Poster';
import { SelectMenu } from '../components/SelectMenu';
import { LoadingBlock, PosterSkeletons, Segmented, StateView } from '../components/ui';
import { errorMessage } from '../lib/ipc';
import {
  COLLECTION_META,
  FIXED_GENRES,
  FIXED_REGIONS,
  FIXED_YEARS,
  fetchCatalogPage,
  fetchCategories,
  genreMatches,
  genreOf,
  invalidateCategoryCache,
  itemMatchesFilters,
  mergeMediaItems,
  normalizeRegion,
  pageIsFolders,
  pickCategoriesForKind,
  sortCollectionItems,
  subCategoriesOf,
} from '../lib/catalog';
import { joinMeta } from '../lib/format';
import { useStore } from '../store';
import type { Category, CollectionKind, MediaItem, SiteView } from '../types';

const PAGE_SIZE = 60;
const MAX_STREAMS = 4;

type SortMode = 'default' | 'newest';

interface Stream {
  id: string;
  siteId: number;
  category: Category;
  page: number;
  hasMore: boolean;
  items: MediaItem[];
}

interface SourceState {
  siteId: number;
  siteName: string;
  siteKey: string;
  status: 'loading' | 'ok' | 'empty' | 'error';
  message?: string;
  streams: Stream[];
}

interface Filters {
  years: string[];
  areas: string[];
  genres: string[];
  sources: number[];
  sort: SortMode;
}

const EMPTY_FILTERS: Filters = { years: [], areas: [], genres: [], sources: [], sort: 'default' };

function filtersStorageKey(kind: CollectionKind): string {
  return `sleetv:collection:${kind}`;
}

function readStoredFilters(kind: CollectionKind): Filters {
  try {
    const raw = sessionStorage.getItem(filtersStorageKey(kind));
    if (!raw) return EMPTY_FILTERS;
    const p = JSON.parse(raw) as Partial<Filters>;
    const strs = (v: unknown): string[] =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    const nums = (v: unknown): number[] =>
      Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)) : [];
    // Keep selections that exist in the fixed option lists; old dynamic values
    // (e.g. "动作片" or "香港") are normalised onto their fixed equivalents.
    const years = strs(p.years).filter((y) => FIXED_YEARS.includes(y));
    const areas = Array.from(
      new Set(strs(p.areas).map((a) => normalizeRegion(a)).filter((a) => FIXED_REGIONS.includes(a))),
    );
    const allowed = FIXED_GENRES[kind];
    const genres = Array.from(
      new Set(
        strs(p.genres)
          .map((g) => {
            if (allowed.includes(g)) return g;
            const core = genreOf(g);
            if (allowed.includes(core)) return core;
            return allowed.find((x) => genreMatches(g, x)) ?? '';
          })
          .filter(Boolean),
      ),
    );
    return {
      years,
      areas,
      genres,
      sources: nums(p.sources),
      sort: p.sort === 'newest' ? 'newest' : 'default',
    };
  } catch {
    return EMPTY_FILTERS;
  }
}

function persistFilters(kind: CollectionKind, f: Filters): void {
  try {
    sessionStorage.setItem(filtersStorageKey(kind), JSON.stringify(f));
  } catch {
    /* session storage unavailable */
  }
}

/** Load the first page of one site for a content section, streaming each stream as it arrives. */
async function loadSiteKind(
  site: SiteView,
  kind: CollectionKind,
  fresh: boolean,
  onUpdate: (state: SourceState) => void,
): Promise<SourceState> {
  const base: SourceState = {
    siteId: site.id,
    siteName: site.name,
    siteKey: site.key,
    status: 'loading',
    streams: [],
  };
  let cats: Category[];
  try {
    cats = await fetchCategories(site.id, fresh);
  } catch (e) {
    return { ...base, status: 'error', message: errorMessage(e) };
  }
  const picked = pickCategoriesForKind(cats, kind);
  if (picked.length === 0) return { ...base, status: 'empty' };

  const streams: Stream[] = [];
  let anyOk = false;
  let lastError = '';

  const addStream = (cat: Category, items: MediaItem[], page: number, hasMore: boolean) => {
    streams.push({
      id: `${site.id}:${cat.id}`,
      siteId: site.id,
      category: cat,
      page,
      hasMore,
      items: items.filter((it) => !it.is_folder),
    });
    onUpdate({ ...base, status: 'ok', streams: streams.slice() });
  };

  const loadCategory = async (cat: Category) => {
    try {
      const first = await fetchCatalogPage(site.id, cat.id, 1, PAGE_SIZE, fresh);
      anyOk = true;
      if (pageIsFolders(first.items)) {
        // TVBox folder category: the real lists live in its sub-categories.
        const subs = subCategoriesOf(cats, cat.id).slice(0, MAX_STREAMS);
        if (subs.length > 0) {
          const subPages = await Promise.all(
            subs.map(async (sub) => {
              try {
                const p = await fetchCatalogPage(site.id, sub.id, 1, PAGE_SIZE, fresh);
                return { sub, p };
              } catch {
                return null;
              }
            }),
          );
          for (const sp of subPages) {
            if (sp) addStream(sp.sub, sp.p.items, sp.p.page, sp.p.has_more);
          }
          return;
        }
      }
      addStream(cat, first.items, first.page, first.has_more);
    } catch (e) {
      lastError = errorMessage(e);
    }
  };

  await Promise.all(picked.map((cat) => loadCategory(cat)));

  if (!anyOk) return { ...base, status: 'error', message: lastError || '无法加载该来源的内容分类' };
  return { ...base, status: 'ok', streams };
}

export function Collection({ kind }: { kind: CollectionKind }) {
  const { enabledSites, activeSite, navigate, catalogVersion, settings, setSetting } = useStore();
  const meta = COLLECTION_META[kind];
  const view = settings.view_mode;

  const [sources, setSources] = useState<SourceState[]>([]);
  const [settled, setSettled] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>(() => readStoredFilters(kind));
  const jobRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const freshRef = useRef(false);

  // Sites that can contribute aggregated content.
  const candidateSites = useMemo(
    () => enabledSites.filter((s) => s.available),
    [enabledSites],
  );

  // ----- aggregate load -----
  useEffect(() => {
    const job = ++jobRef.current;
    loadingMoreRef.current = false;
    setLoadingMore(false);
    if (candidateSites.length === 0) {
      setSources([]);
      setSettled(true);
      return;
    }
    setSettled(false);
    setSources(
      candidateSites.map((s) => ({
        siteId: s.id,
        siteName: s.name,
        siteKey: s.key,
        status: 'loading' as const,
        streams: [],
      })),
    );
    const fresh = freshRef.current;
    freshRef.current = false;
    let remaining = candidateSites.length;
    for (const site of candidateSites) {
      void loadSiteKind(site, kind, fresh, (partial) => {
        if (job !== jobRef.current) return;
        setSources((prev) => prev.map((s) => (s.siteId === site.id ? partial : s)));
      }).then((res) => {
        if (job !== jobRef.current) return;
        setSources((prev) => prev.map((s) => (s.siteId === site.id ? res : s)));
        remaining -= 1;
        if (remaining <= 0) setSettled(true);
      });
    }
    return () => {
      // Invalidate in-flight work when kind/sites change or the page unmounts.
      if (job === jobRef.current) jobRef.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, catalogVersion, reloadKey, candidateSites]);

  // Clear filters when switching between 电影/剧集/动漫 (remount normally handles it).
  useEffect(() => {
    setFilters(readStoredFilters(kind));
  }, [kind]);

  useEffect(() => {
    persistFilters(kind, filters);
  }, [kind, filters]);

  const merged = useMemo(
    () => mergeMediaItems(sources.flatMap((s) => s.streams.flatMap((st) => st.items))),
    [sources],
  );

  // ----- filter option data (fixed per section) -----
  // Options never depend on which sources have answered: the panel renders
  // instantly and keeps the same chips across loads.
  const options = useMemo(
    () => ({
      years: FIXED_YEARS,
      areas: FIXED_REGIONS,
      genres: FIXED_GENRES[kind],
      sources: enabledSites
        .map((s) => ({ id: s.id, name: s.name }))
        .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')),
    }),
    [kind, enabledSites],
  );

  // Drop source selections whose site is no longer enabled.
  useEffect(() => {
    const ids = new Set(options.sources.map((s) => s.id));
    setFilters((prev) => {
      const next = prev.sources.filter((v) => ids.has(v));
      return next.length === prev.sources.length ? prev : { ...prev, sources: next };
    });
  }, [options.sources]);

  const filtered = useMemo(() => {
    const list = merged.filter((it) => itemMatchesFilters(it, filters));
    return sortCollectionItems(list, filters.sort);
  }, [merged, filters]);

  const activeCount =
    filters.years.length + filters.areas.length + filters.genres.length + filters.sources.length;
  const hasActiveFilters = activeCount > 0;

  const loadingCount = sources.filter((s) => s.status === 'loading').length;
  const failedSources = sources.filter((s) => s.status === 'error');
  const emptySources = sources.filter((s) => s.status === 'empty');
  const okSources = sources.filter((s) => s.status === 'ok');
  const hasMore = sources.some((s) => s.streams.some((st) => st.hasMore));

  const reload = useCallback(() => {
    invalidateCategoryCache();
    freshRef.current = true;
    setReloadKey((k) => k + 1);
  }, []);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current) return;
    const targets = sources.flatMap((s) =>
      s.streams.filter((st) => st.hasMore).map((st) => ({ siteId: s.siteId, stream: st })),
    );
    if (targets.length === 0) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const job = jobRef.current;
    const results = await Promise.all(
      targets.map(async ({ siteId, stream }) => {
        try {
          const p = await fetchCatalogPage(siteId, stream.category.id, stream.page + 1, PAGE_SIZE);
          return { id: stream.id, page: p.page, hasMore: p.has_more, items: p.items.filter((i) => !i.is_folder), error: '' };
        } catch (e) {
          return { id: stream.id, page: stream.page, hasMore: stream.hasMore, items: [] as MediaItem[], error: errorMessage(e) };
        }
      }),
    );
    if (job !== jobRef.current) return;
    const byId = new Map(results.map((r) => [r.id, r]));
    setSources((prev) =>
      prev.map((s) => ({
        ...s,
        streams: s.streams.map((st) => {
          const r = byId.get(st.id);
          if (!r || r.error) return st;
          const seen = new Set(st.items.map((i) => `${i.site_id}:${i.key}`));
          const fresh = r.items.filter((i) => !seen.has(`${i.site_id}:${i.key}`));
          return { ...st, page: r.page, hasMore: r.hasMore, items: [...st.items, ...fresh] };
        }),
      })),
    );
    loadingMoreRef.current = false;
    setLoadingMore(false);
  }, [sources]);

  const clearFilters = useCallback(() => {
    setFilters((prev) => ({ ...EMPTY_FILTERS, sort: prev.sort }));
  }, []);

  const toggleIn = (dim: 'years' | 'areas' | 'genres' | 'sources', value: string | number) => {
    setFilters((prev) => {
      const cur = prev[dim] as Array<string | number>;
      const exists = cur.includes(value);
      const next = exists ? cur.filter((v) => v !== value) : [...cur, value];
      return { ...prev, [dim]: next } as Filters;
    });
  };

  const openItem = (item: MediaItem) => {
    navigate({ name: 'detail', siteId: item.site_id, itemKey: item.key, item });
  };

  // ----- render helpers -----
  const quickGenres = options.genres.slice(0, 6);
  const showQuickGenres = options.genres.length >= 2;
  const summaryParts: string[] = [];
  if (loadingCount > 0) summaryParts.push('加载中…');
  if (merged.length > 0) {
    summaryParts.push(hasActiveFilters ? `${filtered.length} / ${merged.length} 部` : `${merged.length} 部`);
  }

  const filterPanel = (
    <div className="filter-panel fade-in" id={`collection-filter-panel-${kind}`}>
      {options.years.length >= 2 && (
        <div className="filter-group">
          <div className="filter-group-label">年份</div>
          <div className="filter-chips is-row">
            {options.years.map((y) => {
              const on = filters.years.includes(y);
              return (
                <button
                  key={y}
                  type="button"
                  className={`filter-chip${on ? ' is-active' : ''}`}
                  data-focusable
                  aria-pressed={on}
                  onClick={() => toggleIn('years', y)}
                >
                  {y}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {options.areas.length >= 2 && (
        <div className="filter-group">
          <div className="filter-group-label">地区</div>
          <div className="filter-chips is-row">
            {options.areas.map((a) => {
              const on = filters.areas.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  className={`filter-chip${on ? ' is-active' : ''}`}
                  data-focusable
                  aria-pressed={on}
                  onClick={() => toggleIn('areas', a)}
                >
                  {a}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {options.genres.length >= 2 && (
        <div className="filter-group">
          <div className="filter-group-label">类型</div>
          <div className="filter-chips">
            {options.genres.map((g) => {
              const on = filters.genres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  className={`filter-chip${on ? ' is-active' : ''}`}
                  data-focusable
                  aria-pressed={on}
                  onClick={() => toggleIn('genres', g)}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {options.sources.length >= 2 && (
        <div className="filter-group">
          <div className="filter-group-label">来源</div>
          <div className="filter-chips">
            {options.sources.map((s) => {
              const on = filters.sources.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`filter-chip${on ? ' is-active' : ''}`}
                  data-focusable
                  aria-pressed={on}
                  onClick={() => toggleIn('sources', s.id)}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="filter-panel-foot">
        <div className="filter-panel-actions">
          <button
            type="button"
            className="btn btn-soft btn-sm"
            data-focusable
            disabled={!hasActiveFilters}
            onClick={clearFilters}
          >
            清空筛选
          </button>
          <button type="button" className="btn btn-soft btn-sm" data-focusable onClick={() => setPanelOpen(false)}>
            收起
          </button>
        </div>
      </div>
    </div>
  );

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [
    ...filters.years.map((y) => ({
      key: `year:${y}`,
      label: `年份：${y}`,
      onRemove: () => toggleIn('years', y),
    })),
    ...filters.areas.map((a) => ({
      key: `area:${a}`,
      label: `地区：${a}`,
      onRemove: () => toggleIn('areas', a),
    })),
    ...filters.genres.map((g) => ({
      key: `genre:${g}`,
      label: `类型：${g}`,
      onRemove: () => toggleIn('genres', g),
    })),
    ...filters.sources.map((id) => ({
      key: `source:${id}`,
      label: `来源：${options.sources.find((s) => s.id === id)?.name ?? `站点 ${id}`}`,
      onRemove: () => toggleIn('sources', id),
    })),
  ];

  // ----- early states -----
  if (enabledSites.length === 0) {
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1 className="page-title">{meta.heading}</h1>
          </div>
        </div>
        <StateView
          kind="source-invalid"
          title="还没有可用的内容来源"
          description="导入配置源并启用站点后即可浏览。"
          actions={
            <button
              type="button"
              className="btn btn-primary"
              data-focusable
              data-autofocus
              onClick={() => navigate({ name: 'sources' })}
            >
              <Database size={16} />
              管理配置源
            </button>
          }
        />
      </div>
    );
  }

  const allSettled = settled;
  const allFailed = allSettled && okSources.length === 0 && failedSources.length > 0;
  const allEmpty = allSettled && okSources.length === 0 && failedSources.length === 0 && emptySources.length > 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{meta.heading}</h1>
        </div>
        <div className="page-head-actions">
          <Segmented
            ariaLabel="视图模式"
            compact
            value={view}
            onChange={(v) => void setSetting('view_mode', v)}
            options={[
              { value: 'poster', title: '海报视图', label: <LayoutGrid size={17} aria-hidden="true" /> },
              { value: 'list', title: '列表视图', label: <List size={17} aria-hidden="true" /> },
            ]}
          />
          <button
            type="button"
            className="icon-btn"
            data-focusable
            title="刷新全部来源"
            aria-label="刷新全部来源"
            onClick={reload}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>

      {(merged.length > 0 || loadingCount > 0) && (
        <div className="collection-toolbar">
          <div className="collection-quick">
            <div className="chips-scroll" role="group" aria-label="快捷筛选">
              <button
                type="button"
                className={`chip-btn${!hasActiveFilters ? ' is-active' : ''}`}
                data-focusable
                aria-pressed={!hasActiveFilters}
                onClick={clearFilters}
              >
                全部
              </button>
              {showQuickGenres &&
                quickGenres.map((g) => {
                  const on = filters.genres.includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      className={`chip-btn${on ? ' is-active' : ''}`}
                      data-focusable
                      aria-pressed={on}
                      onClick={() => toggleIn('genres', g)}
                    >
                      {g}
                    </button>
                  );
                })}
            </div>
            <div className="collection-controls">
              <div className="collection-sort">
                <SelectMenu
                  className="collection-sort-trigger"
                  ariaLabel="排序方式"
                  title="排序方式"
                  menuWidth={148}
                  value={filters.sort}
                  onChange={(v) =>
                    setFilters((prev) => ({ ...prev, sort: v === 'newest' ? 'newest' : 'default' }))
                  }
                  options={[
                    { value: 'default', label: '默认排序' },
                    { value: 'newest', label: '最新（年份）' },
                  ]}
                />
              </div>
              <button
                type="button"
                className={`btn btn-soft btn-sm filter-toggle${panelOpen ? ' is-active' : ''}`}
                data-focusable
                aria-expanded={panelOpen}
                aria-controls={`collection-filter-panel-${kind}`}
                onClick={() => setPanelOpen((v) => !v)}
              >
                <SlidersHorizontal size={15} />
                筛选
                {activeCount > 0 && <span className="filter-count">{activeCount}</span>}
              </button>
            </div>
          </div>

          {panelOpen && filterPanel}

          {hasActiveFilters && (
            <div className="active-filters" aria-label="已选筛选条件">
              {activeChips.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className="active-filter-chip"
                  data-focusable
                  onClick={c.onRemove}
                  aria-label={`移除筛选 ${c.label}`}
                >
                  <span>{c.label}</span>
                  <X size={13} aria-hidden="true" />
                </button>
              ))}
              <button type="button" className="active-filters-clear" data-focusable onClick={clearFilters}>
                清空筛选
              </button>
            </div>
          )}

          <div className="collection-summary" role="status" aria-live="polite">
            {loadingCount > 0 && <span className="spinner sm" aria-hidden="true" />}
            <span>{summaryParts.join(' · ') || '正在准备内容…'}</span>
          </div>
        </div>
      )}

      {/* ----- content ----- */}
      {!allSettled && merged.length === 0 ? (
        <PosterSkeletons count={18} />
      ) : allFailed ? (
        <StateView
          kind="network"
          title={`暂时无法加载${meta.label}内容`}
          description="请检查网络或配置源后重试。"
          actions={
            <>
              <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={reload}>
                <RefreshCw size={16} />
                重试
              </button>
              <button type="button" className="btn btn-soft" data-focusable onClick={() => navigate({ name: 'sources' })}>
                管理配置源
              </button>
            </>
          }
        />
      ) : allEmpty ? (
        <StateView
          kind="empty"
          title={`当前来源没有「${meta.label}」内容分类`}
          actions={
            <>
              {activeSite && (
                <button
                  type="button"
                  className="btn btn-primary"
                  data-focusable
                  data-autofocus
                  onClick={() => navigate({ name: 'browse', siteId: activeSite.id })}
                >
                  按站点分类浏览
                </button>
              )}
              <button type="button" className="btn btn-soft" data-focusable onClick={() => navigate({ name: 'sources' })}>
                管理配置源
              </button>
            </>
          }
        />
      ) : merged.length === 0 ? (
        <StateView
          kind="empty"
          title={`这些来源暂无${meta.label}内容`}
          actions={
            <>
              <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={reload}>
                <RefreshCw size={16} />
                刷新
              </button>
              <button type="button" className="btn btn-soft" data-focusable onClick={() => navigate({ name: 'sources' })}>
                管理配置源
              </button>
            </>
          }
        />
      ) : filtered.length === 0 ? (
        <StateView
          kind="empty"
          title="没有符合筛选条件的作品"
          actions={
            <>
              <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={clearFilters}>
                清空筛选
              </button>
              {hasMore && (
                <button type="button" className="btn btn-soft" data-focusable onClick={() => void loadMore()}>
                  加载更多内容
                </button>
              )}
            </>
          }
        />
      ) : view === 'list' ? (
        <div className="poster-grid is-list fade-in">
          {filtered.map((it, i) => {
            const metaLine = joinMeta([it.year, it.area, it.category, `${(it.alt_sources?.length ?? 0) + 1} 个来源`]);
            return (
              <button
                key={`${it.site_id}:${it.key}`}
                type="button"
                className="list-row"
                data-focusable
                data-autofocus={i === 0 ? 'true' : undefined}
                onClick={() => openItem(it)}
              >
                <span className="list-row-cover">
                  <PosterMedia url={it.cover_url} siteId={it.site_id} title={it.title} />
                </span>
                <span className="list-row-main">
                  <span className="list-row-title">{it.title}</span>
                  {metaLine && <span className="list-row-meta">{metaLine}</span>}
                  {it.description && <span className="list-row-desc">{it.description}</span>}
                </span>
                <ChevronRight size={18} className="list-row-arrow" />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="poster-grid fade-in">
          {filtered.map((it, i) => (
            <PosterCard key={`${it.site_id}:${it.key}`} item={it} onOpen={openItem} autoFocus={i === 0} />
          ))}
        </div>
      )}

      {filtered.length > 0 && (hasMore || loadingCount > 0) && (
        <div className="load-more">
          {loadingMore || loadingCount > 0 ? (
            <LoadingBlock label="加载中…" />
          ) : (
            <button type="button" className="btn btn-soft" data-focusable onClick={() => void loadMore()}>
              加载更多
            </button>
          )}
        </div>
      )}
      {filtered.length > 0 && !hasMore && loadingCount === 0 && (
        <div className="end-note">已显示全部 {filtered.length} 部</div>
      )}
    </div>
  );
}
