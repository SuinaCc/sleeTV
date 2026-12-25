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
import { LoadingBlock, PosterSkeletons, Segmented, StateView } from '../components/ui';
import { errorMessage } from '../lib/ipc';
import {
  COLLECTION_META,
  fetchCatalogPage,
  fetchCategories,
  invalidateCategoryCache,
  mergeMediaItems,
  pageIsFolders,
  pickCategoriesForKind,
  splitAreas,
  subCategoriesOf,
  yearOf,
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
    return {
      years: strs(p.years),
      areas: strs(p.areas),
      genres: strs(p.genres),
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

function sortByCount(map: Map<string, number>, desc: boolean): string[] {
  return Array.from(map.entries())
    .sort((a, b) => (desc ? b[1] - a[1] : a[1] - b[1]) || a[0].localeCompare(b[0], 'zh-CN'))
    .map(([k]) => k);
}

function sortYearsDesc(map: Map<string, number>): string[] {
  return Array.from(map.keys()).sort((a, b) => Number(b) - Number(a));
}

/** Load the first pages of one site for a content section. */
async function loadSiteKind(site: SiteView, kind: CollectionKind): Promise<SourceState> {
  const base: SourceState = {
    siteId: site.id,
    siteName: site.name,
    siteKey: site.key,
    status: 'loading',
    streams: [],
  };
  let cats: Category[];
  try {
    cats = await fetchCategories(site.id);
  } catch (e) {
    return { ...base, status: 'error', message: errorMessage(e) };
  }
  const picked = pickCategoriesForKind(cats, kind);
  if (picked.length === 0) return { ...base, status: 'empty' };

  const streams: Stream[] = [];
  let anyOk = false;
  let lastError = '';

  const pushStream = (cat: Category, items: MediaItem[], page: number, hasMore: boolean) => {
    streams.push({
      id: `${site.id}:${cat.id}`,
      siteId: site.id,
      category: cat,
      page,
      hasMore,
      items: items.filter((it) => !it.is_folder),
    });
  };

  for (const cat of picked) {
    try {
      const first = await fetchCatalogPage(site.id, cat.id, 1, PAGE_SIZE);
      anyOk = true;
      if (pageIsFolders(first.items)) {
        // TVBox folder category: the real lists live in its sub-categories.
        const subs = subCategoriesOf(cats, cat.id).slice(0, MAX_STREAMS);
        if (subs.length > 0) {
          const subPages = await Promise.all(
            subs.map(async (sub) => {
              try {
                const p = await fetchCatalogPage(site.id, sub.id, 1, PAGE_SIZE);
                return { sub, p };
              } catch {
                return null;
              }
            }),
          );
          for (const sp of subPages) {
            if (sp) pushStream(sp.sub, sp.p.items, sp.p.page, sp.p.has_more);
          }
          continue;
        }
      }
      pushStream(cat, first.items, first.page, first.has_more);
    } catch (e) {
      lastError = errorMessage(e);
    }
  }

  if (!anyOk) return { ...base, status: 'error', message: lastError || '无法加载该来源的内容分类' };
  return { ...base, status: 'ok', streams };
}

export function Collection({ kind }: { kind: CollectionKind }) {
  const { enabledSites, activeSite, navigate, catalogVersion, settings, setSetting, toast } = useStore();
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
    let remaining = candidateSites.length;
    for (const site of candidateSites) {
      void loadSiteKind(site, kind).then((res) => {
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

  // ----- filter option data -----
  const options = useMemo(() => {
    const years = new Map<string, number>();
    const areas = new Map<string, number>();
    const genres = new Map<string, number>();
    const sourceNames = new Map<number, string>();
    for (const s of sources) {
      if (s.status === 'ok' && s.streams.some((st) => st.items.length > 0)) sourceNames.set(s.siteId, s.siteName);
    }
    for (const it of merged) {
      const y = yearOf(it);
      if (y) years.set(y, (years.get(y) ?? 0) + 1);
      for (const a of splitAreas(it.area)) areas.set(a, (areas.get(a) ?? 0) + 1);
      const g = (it.category || '').trim();
      if (g) genres.set(g, (genres.get(g) ?? 0) + 1);
      if (!sourceNames.has(it.site_id)) sourceNames.set(it.site_id, it.site_name || '来源');
      for (const r of it.alt_sources ?? []) {
        if (!sourceNames.has(r.site_id)) sourceNames.set(r.site_id, r.site_name || '来源');
      }
    }
    return {
      years: sortYearsDesc(years),
      areas: sortByCount(areas, true),
      genres: sortByCount(genres, true),
      sources: Array.from(sourceNames.entries())
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')),
    };
  }, [merged, sources]);

  // Prune selections that no longer exist once every source has settled.
  useEffect(() => {
    if (!settled) return;
    setFilters((prev) => {
      const years = prev.years.filter((v) => options.years.includes(v));
      const areas = prev.areas.filter((v) => options.areas.includes(v));
      const genres = prev.genres.filter((v) => options.genres.includes(v));
      const srcIds = new Set(options.sources.map((s) => s.id));
      const srcs = prev.sources.filter((v) => srcIds.has(v));
      if (
        years.length === prev.years.length &&
        areas.length === prev.areas.length &&
        genres.length === prev.genres.length &&
        srcs.length === prev.sources.length
      ) {
        return prev;
      }
      return { ...prev, years, areas, genres, sources: srcs };
    });
  }, [settled, options]);

  const filtered = useMemo(() => {
    const f = filters;
    let list = merged.filter((it) => {
      if (f.years.length > 0) {
        const y = yearOf(it);
        if (!y || !f.years.includes(y)) return false;
      }
      if (f.areas.length > 0) {
        const tokens = splitAreas(it.area);
        if (!tokens.some((t) => f.areas.includes(t))) return false;
      }
      if (f.genres.length > 0) {
        if (!f.genres.includes((it.category || '').trim())) return false;
      }
      if (f.sources.length > 0) {
        const ids = new Set<number>([it.site_id, ...(it.alt_sources ?? []).map((r) => r.site_id)]);
        if (!f.sources.some((id) => ids.has(id))) return false;
      }
      return true;
    });
    if (f.sort === 'newest') {
      list = list.slice().sort((a, b) => (Number(yearOf(b)) || 0) - (Number(yearOf(a)) || 0));
    }
    return list;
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
    const failed = results.filter((r) => r.error).length;
    if (failed > 0) {
      toast(`有 ${failed} 个来源的下一页加载失败，已保留当前内容`, 'error');
    }
    loadingMoreRef.current = false;
    setLoadingMore(false);
  }, [sources, toast]);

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
  if (loadingCount > 0) {
    summaryParts.push(`正在汇总 ${sources.length - loadingCount}/${sources.length} 个来源…`);
  }
  if (merged.length > 0) {
    summaryParts.push(`已加载 ${merged.length} 部`);
    if (hasActiveFilters) summaryParts.push(`筛选后 ${filtered.length} 部`);
    const contributing = options.sources.filter((s) =>
      merged.some(
        (it) =>
          it.site_id === s.id || (it.alt_sources ?? []).some((r) => r.site_id === s.id && r.site_name === s.name),
      ),
    ).length;
    if (contributing > 0) summaryParts.push(`${contributing} 个来源`);
    if (hasMore) summaryParts.push('仍有更多内容');
  }
  if (failedSources.length > 0) summaryParts.push(`${failedSources.length} 个来源加载失败`);

  const filterPanel = (
    <div className="filter-panel fade-in" id={`collection-filter-panel-${kind}`}>
      {options.years.length >= 2 && (
        <div className="filter-group">
          <div className="filter-group-label">年份</div>
          <div className="filter-chips">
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
          <div className="filter-chips">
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
          <div className="filter-group-label">类型 / 题材</div>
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
          <div className="filter-group-label">来源站点</div>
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
        <span className="filter-hint">同一维度多选取并集，不同维度之间取交集。筛选基于已加载的内容。</span>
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
            <div className="page-sub">{meta.description}</div>
          </div>
        </div>
        <StateView
          kind="source-invalid"
          title="还没有可用的内容来源"
          description="导入配置源并启用站点后，才能跨来源浏览电影、剧集和动漫。"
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
          <div className="page-sub">{meta.description}</div>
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
              <label className="collection-sort">
                <span className="sr-only">排序方式</span>
                <select
                  className="select"
                  data-focusable
                  value={filters.sort}
                  onChange={(e) =>
                    setFilters((prev) => ({ ...prev, sort: e.target.value === 'newest' ? 'newest' : 'default' }))
                  }
                >
                  <option value="default">默认排序</option>
                  <option value="newest">最新（年份）</option>
                </select>
              </label>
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
            {failedSources.length > 0 && (
              <>
                <span className="collection-summary-err" title={failedSources.map((s) => `${s.siteName}：${s.message ?? '失败'}`).join('\n')}>
                  {failedSources.map((s) => s.siteName).join('、')} 加载失败
                </span>
                <button type="button" className="link-btn" data-focusable onClick={reload}>
                  重试
                </button>
              </>
            )}
          </div>
          {failedSources.length > 0 && (
            <ul className="collection-err-list">
              {failedSources.map((s) => (
                <li key={s.siteId}>
                  <b>{s.siteName}</b>：{s.message || '加载失败'}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ----- content ----- */}
      {!allSettled && merged.length === 0 ? (
        <PosterSkeletons count={18} />
      ) : allFailed ? (
        <StateView
          kind="network"
          title={`暂时无法加载${meta.label}内容`}
          description="所有来源都加载失败了，请检查网络或配置源后重试。"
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
          description="已启用站点的分类中没有找到对应的内容分类。你仍然可以按站点分类逐个浏览。"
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
          description="站点返回了空的内容列表。可以稍后刷新，或到配置源启用更多站点。"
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
          description={`已加载 ${merged.length} 部${meta.label}，当前筛选条件下没有匹配项。可以移除部分条件，或清空筛选查看全部。`}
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
            <LoadingBlock label={loadingCount > 0 ? '正在汇总更多来源…' : '正在加载更多…'} />
          ) : (
            <button type="button" className="btn btn-soft" data-focusable onClick={() => void loadMore()}>
              加载更多
            </button>
          )}
        </div>
      )}
      {filtered.length > 0 && !hasMore && loadingCount === 0 && (
        <div className="end-note">
          已显示全部 {filtered.length} 部{hasActiveFilters ? `（共加载 ${merged.length} 部）` : ''}
        </div>
      )}
    </div>
  );
}
