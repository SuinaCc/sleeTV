import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Clapperboard, Database, RefreshCw } from 'lucide-react';
import { Hero } from '../components/Hero';
import { PosterCard, WideCard } from '../components/Poster';
import { Shelf } from '../components/Shelf';
import { StateView } from '../components/ui';
import { ImportModal } from '../components/ImportModal';
import { call, errorMessage } from '../lib/ipc';
import { formatTime, progressRatio, timeAgo } from '../lib/format';
import { useStore } from '../store';
import type { Category, Favorite, MediaItem, Page, WatchHistory } from '../types';

interface CategoryShelf {
  category: Category;
  items: MediaItem[];
}

const MAX_SHELVES = 5;
const SHELF_PAGE_SIZE = 14;

function favoriteToItem(f: Favorite): MediaItem {
  return {
    key: f.item_key,
    site_id: f.site_id,
    site_key: f.site_key,
    site_name: f.site_key,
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
    activeSource,
    sources,
    navigate,
    openPlayer,
    catalogVersion,
    libraryVersion,
    refreshMeta,
  } = useStore();

  const siteId = activeSite?.id ?? 0;
  const siteAvailable = activeSite?.available !== false;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shelves, setShelves] = useState<CategoryShelf[]>([]);
  const [history, setHistory] = useState<WatchHistory[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number>(0);
  const reqRef = useRef(0);

  const load = useCallback(async () => {
    if (!siteId || !siteAvailable) {
      setLoading(false);
      setShelves([]);
      setError(null);
      return;
    }
    const req = ++reqRef.current;
    setLoading(true);
    setError(null);
    try {
      const [cats, hist, favs] = await Promise.all([
        call<Category[]>('catalog_categories', { siteId }),
        call<Page<WatchHistory>>('history_list', { page: 1, pageSize: 12 }).catch(() => null),
        call<Page<Favorite>>('favorite_list', { targetType: 'vod', page: 1, pageSize: 14 }).catch(() => null),
      ]);
      if (req !== reqRef.current) return;
      setHistory((hist?.items ?? []).filter((h) => h.available !== false));
      setFavorites(favs?.items ?? []);

      const pick = cats.filter((c) => c.name.trim().length > 0).slice(0, MAX_SHELVES);
      const pages = await Promise.all(
        pick.map((c) =>
          call<Page<MediaItem>>('catalog_list', {
            siteId,
            categoryId: c.id,
            page: 1,
            pageSize: SHELF_PAGE_SIZE,
          }).catch(() => null),
        ),
      );
      if (req !== reqRef.current) return;
      const next: CategoryShelf[] = [];
      pick.forEach((c, i) => {
        const items = pages[i]?.items ?? [];
        if (items.length > 0) next.push({ category: c, items });
      });
      setShelves(next);
      setUpdatedAt(Date.now());
    } catch (e) {
      if (req !== reqRef.current) return;
      setError(errorMessage(e));
      setShelves([]);
    } finally {
      if (req === reqRef.current) setLoading(false);
    }
  }, [siteId, siteAvailable]);

  useEffect(() => {
    void load();
  }, [load, catalogVersion, reloadKey]);

  const openDetail = (item: MediaItem) => {
    navigate({ name: 'detail', siteId: item.site_id, itemKey: item.key, item });
  };

  const playItem = (item: MediaItem) => {
    openPlayer({ kind: 'vod', item, lineIndex: 0, episodeIndex: 0, startPosition: 0 });
  };

  const heroItems = useMemo(() => {
    const out: MediaItem[] = [];
    const seen = new Set<string>();
    for (const s of shelves) {
      for (const it of s.items) {
        const id = `${it.site_id}:${it.key}`;
        if (seen.has(id)) continue;
        seen.add(id);
        out.push(it);
        if (out.length >= 5) return out;
      }
    }
    return out;
  }, [shelves]);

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
            SleeTV 不内置任何内容源或示例内容。导入一份 JSON 配置后，就能在这里看到站点分类、推荐内容、继续观看与收藏。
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

  if (!siteId || !activeSite) {
    return (
      <div className="page">
        <div className="page-head">
          <div>
            <h1 className="page-title">首页</h1>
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
  const historyAvailable = history.length > 0;
  const favAvailable = favorites.length > 0;

  return (
    <div className="page">
      {loading && !hasContent && !historyAvailable && !favAvailable ? (
        <HomeSkeleton />
      ) : !siteAvailable ? (
        <StateView
          kind="source-invalid"
          title={`「${activeSite.name}」在桌面端不可用`}
          description={
            activeSite.unavailable_reason ||
            '该站点依赖 Android 专有扩展（Spider / 插件），SleeTV 不会加载或执行此类扩展。'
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
      ) : error && !hasContent ? (
        <StateView
          kind="network"
          title={`无法加载「${activeSite.name}」的内容`}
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
        <>
          {hasContent ? (
            <Hero items={heroItems} onPlay={playItem} onDetails={openDetail} />
          ) : (
            <div className="welcome fade-in" style={{ marginTop: 24 }}>
              <div className="welcome-icon">
                <Clapperboard size={30} />
              </div>
              <h2>{activeSite.name} 暂无分类内容</h2>
              <p>
                这个站点没有返回可展示的分类或影片。可以尝试切换站点、刷新配置源，或检查该站点是否暂时不可用。
              </p>
              <div className="row" style={{ gap: 10, marginTop: 8 }}>
                <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => setReloadKey((k) => k + 1)}>
                  <RefreshCw size={16} />
                  重新加载
                </button>
                <button type="button" className="btn btn-soft" data-focusable onClick={() => navigate({ name: 'browse', siteId: activeSite.id })}>
                  打开浏览页
                </button>
              </div>
            </div>
          )}

          {historyAvailable && (
            <Shelf title="继续观看">
              {history.map((h, i) => {
                const ratio = progressRatio(h.position_sec, h.duration_sec);
                const ep = h.episode_name || (h.line_name ? h.line_name : '继续播放');
                const timePart =
                  h.duration_sec > 0
                    ? `${formatTime(h.position_sec)} / ${formatTime(h.duration_sec)}`
                    : formatTime(h.position_sec);
                return (
                  <WideCard
                    key={`${h.id}:${h.item.site_id}:${h.item.key}`}
                    item={h.item}
                    episodeLabel={ep}
                    timeLabel={`${timePart} · ${timeAgo(h.updated_at)}`}
                    subLabel={[h.item.site_name || h.line_name, timeAgo(h.updated_at)].filter(Boolean).join(' · ')}
                    progress={ratio}
                    autoFocus={i === 0}
                    onOpen={() =>
                      openPlayer({
                        kind: 'vod',
                        item: h.item,
                        lineIndex: h.line_index,
                        episodeIndex: h.episode_index,
                        startPosition: h.position_sec,
                        skipResumePrompt: true,
                      })
                    }
                  />
                );
              })}
            </Shelf>
          )}

          {favAvailable && (
            <Shelf
              title="最近收藏"
              actionLabel="查看全部"
              onAction={() => navigate({ name: 'favorites', tab: 'vod' })}
            >
              {favorites.map((f) => {
                const item = favoriteToItem(f);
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

          {shelves.map((s, si) => (
            <Shelf
              key={s.category.id}
              title={s.category.name}
              actionLabel="查看全部"
              onAction={() =>
                navigate({
                  name: 'browse',
                  siteId: activeSite.id,
                  categoryId: s.category.id,
                  categoryName: s.category.name,
                })
              }
            >
              {s.items.map((it, i) => (
                <PosterCard
                  key={`${it.site_id}:${it.key}`}
                  item={it}
                  onOpen={openDetail}
                  autoFocus={!historyAvailable && !favAvailable && si === 0 && i === 0}
                />
              ))}
            </Shelf>
          ))}

          {hasContent && (
            <div className="row" style={{ justifyContent: 'center', marginTop: 18, gap: 10 }}>
              <span className="home-refresh-note">
                <RefreshCw size={12} />
                {activeSource ? `${activeSource.name} · ` : ''}
                {enabledSites.length} 个站点 · {updatedAt ? `刷新于 ${timeAgo(updatedAt / 1000)}` : ''}
              </span>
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
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                data-focusable
                onClick={() => navigate({ name: 'browse', siteId: activeSite.id })}
              >
                浏览全部
                <ArrowRight size={13} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
