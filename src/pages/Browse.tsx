import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, LayoutGrid, List, RefreshCw } from 'lucide-react';
import { PosterCard, PosterMedia } from '../components/Poster';
import { PosterSkeletons, Segmented, StateView, LoadingBlock } from '../components/ui';
import { call, errorMessage } from '../lib/ipc';
import { joinMeta } from '../lib/format';
import { useStore } from '../store';
import type { Category, MediaItem, Page } from '../types';

const PAGE_SIZE = 24;

export function Browse({ siteId, categoryId, categoryName }: { siteId: number; categoryId?: string; categoryName?: string }) {
  const { sites, settings, setSetting, navigate, catalogVersion } = useStore();
  const site = sites.find((s) => s.id === siteId);

  const [categories, setCategories] = useState<Category[]>([]);
  const [catsState, setCatsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [catsError, setCatsError] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState<string>(categoryId ?? '');

  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [listState, setListState] = useState<'idle' | 'loading' | 'ready' | 'error'>('loading');
  const [listError, setListError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const listReqRef = useRef(0);
  const catReqRef = useRef(0);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingMoreRef = useRef(false);

  const view = settings.view_mode;

  // ----- categories -----
  useEffect(() => {
    const req = ++catReqRef.current;
    setCatsState('loading');
    setCatsError(null);
    setActiveCat(categoryId ?? '');
    call<Category[]>('catalog_categories', { siteId })
      .then((cats) => {
        if (req !== catReqRef.current) return;
        setCategories(cats);
        setCatsState('ready');
        setActiveCat((cur) => {
          if (cur) return cur;
          return cats.find((c) => c.name.trim())?.id ?? cats[0]?.id ?? '';
        });
      })
      .catch((e) => {
        if (req !== catReqRef.current) return;
        setCatsError(errorMessage(e));
        setCatsState('error');
      });
  }, [siteId, categoryId, reloadKey]);

  // ----- list -----
  const fetchPage = useCallback(
    async (cat: string, nextPage: number, append: boolean) => {
      const req = ++listReqRef.current;
      if (append) {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      } else {
        loadingMoreRef.current = false;
        setListState('loading');
        setListError(null);
        setItems([]);
        setHasMore(false);
        setTotal(0);
      }
      try {
        const res = await call<Page<MediaItem>>('catalog_list', {
          siteId,
          categoryId: cat || undefined,
          page: nextPage,
          pageSize: PAGE_SIZE,
        });
        if (req !== listReqRef.current) return;
        setItems((prev) => {
          if (!append) return res.items;
          const seen = new Set(prev.map((i) => `${i.site_id}:${i.key}`));
          return [...prev, ...res.items.filter((i) => !seen.has(`${i.site_id}:${i.key}`))];
        });
        setPage(res.page || nextPage);
        setHasMore(Boolean(res.has_more));
        setTotal(res.total ?? res.items.length);
        setListState('ready');
      } catch (e) {
        if (req !== listReqRef.current) return;
        if (append) {
          setListError(null);
        } else {
          setListError(errorMessage(e));
          setListState('error');
        }
      } finally {
        if (req === listReqRef.current) {
          loadingMoreRef.current = false;
          setLoadingMore(false);
        }
      }
    },
    [siteId],
  );

  useEffect(() => {
    if (!activeCat && catsState !== 'ready') return;
    if (catsState === 'ready' && categories.length === 0) return;
    void fetchPage(activeCat, 1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, activeCat, fetchPage, catalogVersion, reloadKey, catsState]);

  const loadMore = useCallback(() => {
    if (loadingMoreRef.current || !hasMore || listState !== 'ready') return;
    if (!loadingMoreRef.current) void fetchPage(activeCat, page + 1, true);
  }, [activeCat, page, hasMore, listState, fetchPage]);

  // Infinite scroll sentinel.
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { rootMargin: '320px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loadMore]);

  const activeCatObj = useMemo(
    () => categories.find((c) => c.id === activeCat),
    [categories, activeCat],
  );
  const titleText = site?.name ?? '浏览';
  const catTitle =
    activeCatObj?.name ??
    (activeCat && activeCat === categoryId ? categoryName ?? '' : '') ??
    (activeCat && !activeCatObj ? '文件夹' : '');

  const openDetail = (item: MediaItem) => {
    if (item.is_folder) {
      // TVBox folder card: treat its id as a sub-category of the same site.
      if (item.key !== activeCat) setActiveCat(item.key);
      return;
    }
    navigate({ name: 'detail', siteId: item.site_id, itemKey: item.key, item });
  };

  const switchCat = (id: string) => {
    if (id === activeCat) return;
    setActiveCat(id);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{titleText}</h1>
          <div className="page-sub">
            {catTitle || '选择分类开始浏览'}
            {listState === 'ready' && total > 0 ? ` · 共 ${total} 部` : ''}
          </div>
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
            title="刷新"
            aria-label="刷新"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>

      {catsState === 'loading' && categories.length === 0 ? (
        <div className="chips-scroll" aria-hidden="true">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ width: 72, height: 34, borderRadius: 999, flex: 'none' }} />
          ))}
        </div>
      ) : catsState === 'error' ? (
        <StateView
          kind="network"
          title="无法加载分类"
          description={catsError ?? undefined}
          actions={
            <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshCw size={16} />
              重试
            </button>
          }
        />
      ) : categories.length === 0 ? (
        <StateView
          kind="empty"
          title="这个站点没有分类"
          description="站点返回了空的分类列表。可以尝试刷新配置源或切换站点。"
          actions={
            <button type="button" className="btn btn-soft" data-focusable onClick={() => navigate({ name: 'sources' })}>
              前往配置源
            </button>
          }
        />
      ) : (
        <>
          <div className="chips-scroll" data-shelf role="tablist" aria-label="分类">
            {categories.map((c, i) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={c.id === activeCat}
                className={`chip-btn${c.id === activeCat ? ' is-active' : ''}`}
                data-focusable
                data-autofocus={c.id === activeCat && i === 0 ? 'true' : undefined}
                onClick={() => switchCat(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>

          {listState === 'loading' ? (
            <PosterSkeletons count={12} />
          ) : listState === 'error' ? (
            <StateView
              kind="network"
              title="内容加载失败"
              description={listError ?? undefined}
              actions={
                <button
                  type="button"
                  className="btn btn-primary"
                  data-focusable
                  data-autofocus
                  onClick={() => void fetchPage(activeCat, 1, false)}
                >
                  <RefreshCw size={16} />
                  重试
                </button>
              }
            />
          ) : items.length === 0 ? (
            <StateView
              kind="empty"
              title="该分类暂无内容"
              description="换一个分类看看，或者稍后刷新重试。"
              actions={
                <button type="button" className="btn btn-soft" data-focusable onClick={() => setReloadKey((k) => k + 1)}>
                  <RefreshCw size={16} />
                  刷新
                </button>
              }
            />
          ) : view === 'list' ? (
            <div className="poster-grid is-list fade-in">
              {items.map((it, i) => {
                const meta = joinMeta([it.year, it.area, it.category, it.remarks]);
                return (
                  <button
                    key={`${it.site_id}:${it.key}`}
                    type="button"
                    className="list-row"
                    data-focusable
                    data-autofocus={i === 0 ? 'true' : undefined}
                    onClick={() => openDetail(it)}
                  >
                    <span className="list-row-cover">
                      <PosterMedia url={it.cover_url} siteId={it.site_id} title={it.title} />
                    </span>
                    <span className="list-row-main">
                      <span className="list-row-title">{it.title}</span>
                      {meta && <span className="list-row-meta">{meta}</span>}
                      {it.description && <span className="list-row-desc">{it.description}</span>}
                    </span>
                    <ChevronRight size={18} className="list-row-arrow" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="poster-grid fade-in">
              {items.map((it, i) => (
                <PosterCard
                  key={`${it.site_id}:${it.key}`}
                  item={it}
                  onOpen={openDetail}
                  autoFocus={i === 0}
                />
              ))}
            </div>
          )}

          {listState === 'ready' && items.length > 0 && (
            <>
              <div ref={sentinelRef} style={{ height: 1 }} />
              {hasMore ? (
                <div className="load-more">
                  {loadingMore ? (
                    <LoadingBlock label="正在加载更多…" />
                  ) : (
                    <button type="button" className="btn btn-soft" data-focusable onClick={loadMore}>
                      加载更多
                    </button>
                  )}
                </div>
              ) : (
                <div className="end-note">已经到底了 · 共 {items.length} 部</div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
