import { useCallback, useEffect, useState } from 'react';
import { Heart, Play, RefreshCw, Trash2, Tv } from 'lucide-react';
import { PosterCard, WideCard } from '../components/Poster';
import { Segmented, StateView, LoadingBlock, PosterSkeletons } from '../components/ui';
import { call, errorMessage } from '../lib/ipc';
import { formatTime, parseJsonSafe, progressRatio, timeAgo } from '../lib/format';
import { useStore } from '../store';
import type { Favorite, LiveChannel, MediaItem, Page, WatchHistory } from '../types';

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

interface LiveFavoriteExtra {
  channel_id?: number;
  group?: string;
  live_source_id?: number;
  stream_url?: string;
  tvg_id?: string;
}

export function favoriteToLiveChannel(f: Favorite): LiveChannel | null {
  const extra = parseJsonSafe<LiveFavoriteExtra>(f.extra_json || '{}', {});
  const id = Number(extra.channel_id);
  if (!Number.isFinite(id) || id <= 0) return null;
  return {
    id,
    live_source_id: Number(extra.live_source_id) || 0,
    group_id: 0,
    group_name: extra.group || '',
    name: f.title,
    stream_url: extra.stream_url || '',
    tvg_id: extra.tvg_id || '',
    logo: f.cover_url || '',
  };
}

// ---------------------------------------------------------------------------
// Favorites
// ---------------------------------------------------------------------------

export function FavoritesPage({ tab: initialTab }: { tab?: 'vod' | 'live' }) {
  const { navigate, openPlayer, toast, bumpLibrary, libraryVersion } = useStore();
  const [tab, setTab] = useState<'vod' | 'live'>(initialTab === 'live' ? 'live' : 'vod');
  const [items, setItems] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    setTab(initialTab === 'live' ? 'live' : 'vod');
  }, [initialTab]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await call<Page<Favorite>>('favorite_list', { targetType: tab, page: 1, pageSize: 300 });
      setItems(res.items ?? []);
    } catch (e) {
      setError(errorMessage(e));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load, reloadKey, libraryVersion]);

  const openVod = (f: Favorite) => {
    navigate({ name: 'detail', siteId: f.site_id, itemKey: f.item_key });
  };

  const openLive = (f: Favorite) => {
    const ch = favoriteToLiveChannel(f);
    if (!ch) {
      toast('该直播收藏已缺少频道信息，请重新收藏。', 'error');
      return;
    }
    openPlayer({ kind: 'live', channel: ch });
  };

  const remove = async (f: Favorite) => {
    if (busyId !== null) return;
    setBusyId(f.id);
    try {
      if (f.target_type === 'live') {
        await call('live_channel_favorite_remove', { favoriteId: f.id });
      } else {
        await call('favorite_toggle', {
          targetType: 'vod',
          itemKey: f.item_key,
          title: f.title,
          coverUrl: f.cover_url,
          siteKey: f.site_key,
          siteId: f.site_id,
          sourceId: f.source_id,
          subtitle: f.subtitle,
        });
      }
      setItems((prev) => prev.filter((x) => x.id !== f.id));
      bumpLibrary();
      toast('已取消收藏', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">收藏</h1>
          <div className="page-sub">
            {loading ? '正在加载收藏…' : `${items.length} 个${tab === 'live' ? '直播频道' : '影视'}收藏`}
          </div>
        </div>
        <div className="page-head-actions">
          <button
            type="button"
            className="icon-btn"
            data-focusable
            title="刷新"
            aria-label="刷新收藏"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>

      <div className="library-tabs">
        <Segmented
          ariaLabel="收藏类型"
          value={tab}
          onChange={(v) => setTab(v)}
          options={[
            {
              value: 'vod',
              label: (
                <>
                  <Heart size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
                  影视收藏
                </>
              ),
              autofocus: true,
            },
            {
              value: 'live',
              label: (
                <>
                  <Tv size={14} style={{ verticalAlign: -2, marginRight: 5 }} />
                  直播收藏
                </>
              ),
            },
          ]}
        />
      </div>

      {loading && items.length === 0 ? (
        tab === 'vod' ? (
          <PosterSkeletons count={12} />
        ) : (
          <LoadingBlock label="正在加载直播收藏…" />
        )
      ) : error ? (
        <StateView
          kind="network"
          title="无法加载收藏"
          description={error}
          actions={
            <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => void load()}>
              <RefreshCw size={16} />
              重试
            </button>
          }
        />
      ) : items.length === 0 ? (
        <StateView
          kind="empty"
          title={tab === 'live' ? '还没有收藏的直播频道' : '还没有收藏的影视'}
          description={
            tab === 'live'
              ? '在「直播」中点击频道右上角的星标即可收藏，常看的频道会出现在这里。'
              : '在影片详情页点击「收藏」，喜欢的内容就会保存在这里（仅存储在本机）。'
          }
          actions={
            <button
              type="button"
              className="btn btn-primary"
              data-focusable
              data-autofocus
              onClick={() => navigate(tab === 'live' ? { name: 'live' } : { name: 'search' })}
            >
              {tab === 'live' ? '去看看直播' : '去搜索影片'}
            </button>
          }
        />
      ) : tab === 'vod' ? (
        <div className="poster-grid fade-in">
          {items.map((f, i) => (
            <div key={f.id} className="wide-item">
              <PosterCard item={favoriteToItem(f)} showSource autoFocus={i === 0} onOpen={() => openVod(f)} />
              <button
                type="button"
                className="icon-btn wide-remove"
                data-focusable
                title="取消收藏"
                aria-label={`取消收藏 ${f.title}`}
                disabled={busyId === f.id}
                onClick={(e) => {
                  e.stopPropagation();
                  void remove(f);
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="channel-grid fade-in">
          {items.map((f) => (
            <div key={f.id} className="wide-item">
              <button
                type="button"
                className="channel-card"
                style={{ width: '100%' }}
                data-focusable
                title={f.title}
                onClick={() => openLive(f)}
              >
                <span className="channel-logo">
                  {f.cover_url ? (
                    <img
                      src={f.cover_url}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : null}
                  {Array.from(f.title.trim() || '?')[0]}
                </span>
                <span className="channel-name">
                  {f.title}
                  {f.subtitle ? <small style={{ display: 'block', fontWeight: 500, opacity: 0.65 }}>{f.subtitle}</small> : null}
                </span>
              </button>
              <button
                type="button"
                className="icon-btn wide-remove"
                data-focusable
                title="取消收藏"
                aria-label={`取消收藏 ${f.title}`}
                disabled={busyId === f.id}
                onClick={() => void remove(f)}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Watch history
// ---------------------------------------------------------------------------

export function HistoryPage() {
  const { navigate, openPlayer, toast, confirm, bumpLibrary, libraryVersion } = useStore();
  const [items, setItems] = useState<WatchHistory[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);

  const fetchPage = useCallback(async (nextPage: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await call<Page<WatchHistory>>('history_list', { page: nextPage, pageSize: 60 });
      setItems((prev) => {
        if (!append) return res.items ?? [];
        const seen = new Set(prev.map((x) => x.id));
        return [...prev, ...(res.items ?? []).filter((x) => !seen.has(x.id))];
      });
      setPage(res.page || nextPage);
      setHasMore(Boolean(res.has_more));
      setTotal(res.total ?? res.items?.length ?? 0);
    } catch (e) {
      if (append) toast(errorMessage(e), 'error');
      else {
        setError(errorMessage(e));
        setItems([]);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [toast]);

  useEffect(() => {
    void fetchPage(1, false);
  }, [fetchPage, reloadKey, libraryVersion]);

  const continueWatch = (h: WatchHistory) => {
    openPlayer({
      kind: 'vod',
      item: h.item,
      lineIndex: h.line_index,
      episodeIndex: h.episode_index,
      startPosition: h.position_sec,
      skipResumePrompt: true,
    });
  };

  const removeOne = async (h: WatchHistory) => {
    try {
      await call('history_delete', { id: h.id });
      setItems((prev) => prev.filter((x) => x.id !== h.id));
      setTotal((t) => Math.max(0, t - 1));
      bumpLibrary();
      toast('已删除该播放记录', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const clearAll = async () => {
    if (busy) return;
    const ok = await confirm({
      title: '清空观看历史',
      message: '将删除全部观看记录与本地播放进度，此操作不可撤销。收藏内容不受影响。',
      confirmText: '全部清空',
      cancelText: '取消',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await call<{ removed: number }>('history_clear', { confirm: true });
      setItems([]);
      setTotal(0);
      setHasMore(false);
      bumpLibrary();
      toast(`已清空 ${res.removed ?? 0} 条观看记录`, 'success');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">观看历史</h1>
          <div className="page-sub">
            {loading ? '正在加载历史记录…' : `${total} 条记录 · 仅保存在本机`}
          </div>
        </div>
        <div className="page-head-actions">
          <button
            type="button"
            className="icon-btn"
            data-focusable
            title="刷新"
            aria-label="刷新历史"
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RefreshCw size={17} />
          </button>
          <button
            type="button"
            className="btn btn-soft"
            data-focusable
            disabled={busy || items.length === 0}
            onClick={() => void clearAll()}
          >
            <Trash2 size={15} />
            清空历史
          </button>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <LoadingBlock label="正在加载观看历史…" />
      ) : error ? (
        <StateView
          kind="network"
          title="无法加载观看历史"
          description={error}
          actions={
            <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshCw size={16} />
              重试
            </button>
          }
        />
      ) : items.length === 0 ? (
        <StateView
          kind="empty"
          title="还没有观看记录"
          description="播放过的影片会自动记录在这里，方便随时继续观看。"
          actions={
            <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => navigate({ name: 'search' })}>
              <Play size={16} />
              去找一部影片
            </button>
          }
        />
      ) : (
        <>
          <div className="wide-grid fade-in">
            {items.map((h, i) => {
              const ratio = progressRatio(h.position_sec, h.duration_sec);
              const epLabel = h.episode_name || h.line_name || '播放';
              const timeLabel =
                h.duration_sec > 0
                  ? `${formatTime(h.position_sec)} / ${formatTime(h.duration_sec)}`
                  : formatTime(h.position_sec);
              const sub = [h.item.site_name || h.item.site_key, h.available === false ? '来源暂不可用' : '', timeAgo(h.updated_at)]
                .filter(Boolean)
                .join(' · ');
              return (
                <div key={h.id} className="wide-item">
                  <WideCard
                    item={h.item}
                    episodeLabel={epLabel}
                    timeLabel={timeLabel}
                    subLabel={sub}
                    progress={ratio}
                    autoFocus={i === 0}
                    onOpen={() => continueWatch(h)}
                  />
                  <button
                    type="button"
                    className="icon-btn wide-remove"
                    data-focusable
                    title="删除记录"
                    aria-label={`删除 ${h.item.title} 的观看记录`}
                    onClick={() => void removeOne(h)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
          {hasMore && (
            <div className="load-more">
              {loadingMore ? (
                <LoadingBlock label="正在加载更多…" />
              ) : (
                <button type="button" className="btn btn-soft" data-focusable onClick={() => void fetchPage(page + 1, true)}>
                  加载更多
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
