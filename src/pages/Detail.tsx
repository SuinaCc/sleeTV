import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppWindow,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Heart,
  Layers,
  Play,
  RefreshCw,
} from 'lucide-react';
import { ExternalLaunch } from '../components/ExternalLaunch';
import { PosterMedia } from '../components/Poster';
import { LoadingBlock, StateView } from '../components/ui';
import { call, errorMessage } from '../lib/ipc';
import { formatTime, isFinished, joinMeta, progressRatio, tintClass } from '../lib/format';
import { usePoster } from '../lib/poster';
import { useStore } from '../store';
import type { Detail, Favorite, MediaItem, Page, WatchHistory } from '../types';

export interface DetailPageProps {
  siteId: number;
  itemKey: string;
  seedItem?: MediaItem;
  autoPlay?: boolean;
}

export function DetailPage({ siteId, itemKey, seedItem, autoPlay }: DetailPageProps) {
  const { openPlayer, navigate, back, toast, bumpLibrary, libraryVersion } = useStore();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [hist, setHist] = useState<WatchHistory | null>(null);
  const [favorited, setFavorited] = useState(false);
  const [favBusy, setFavBusy] = useState(false);
  const [selectedLine, setSelectedLine] = useState(0);
  const [selectedEpisode, setSelectedEpisode] = useState(0);
  const [descExpanded, setDescExpanded] = useState(false);
  const [extOpen, setExtOpen] = useState(false);

  const autoPlayedRef = useRef(false);
  const openPlayerRef = useRef(openPlayer);
  openPlayerRef.current = openPlayer;

  const item: MediaItem | null = detail?.item ?? seedItem ?? null;
  const ambientUrl = item?.backdrop_url || item?.cover_url || '';
  const { src: ambientSrc } = usePoster(ambientUrl, siteId);

  // Load detail + history + favorite state.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setDetail(null);
    setHist(null);
    setSelectedLine(0);
    setSelectedEpisode(0);
    setDescExpanded(false);
    (async () => {
      try {
        const [d, histPage, favPage] = await Promise.all([
          call<Detail>('vod_detail', { siteId, itemKey }),
          call<Page<WatchHistory>>('history_list', { page: 1, pageSize: 200 }).catch(() => null),
          call<Page<Favorite>>('favorite_list', { targetType: 'vod', page: 1, pageSize: 500 }).catch(() => null),
        ]);
        if (cancelled) return;
        setDetail(d);
        const h = histPage?.items.find((x) => x.item.site_id === siteId && x.item.key === itemKey) ?? null;
        setHist(h);
        let li = 0;
        let ei = 0;
        if (h) {
          li = Math.max(0, Math.min(h.line_index, Math.max(0, d.lines.length - 1)));
          const eps = d.lines[li]?.episodes.length ?? 0;
          ei = Math.max(0, Math.min(h.episode_index, Math.max(0, eps - 1)));
          setSelectedLine(li);
          setSelectedEpisode(ei);
        }
        setFavorited(Boolean(favPage?.items.some((f) => f.target_type === 'vod' && f.site_id === siteId && f.item_key === itemKey)));
        if (autoPlay && !autoPlayedRef.current) {
          autoPlayedRef.current = true;
          const line = d.lines[li];
          if (line && line.episodes.length > 0) {
            const pos = h && h.line_index === li && h.episode_index === ei && !isFinished(h.position_sec, h.duration_sec) ? h.position_sec : 0;
            openPlayerRef.current({
              kind: 'vod',
              item: d.item,
              lineIndex: li,
              episodeIndex: ei,
              startPosition: pos,
              detail: d,
              skipResumePrompt: pos > 0,
            });
          }
        }
      } catch (e) {
        if (!cancelled) setError(errorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [siteId, itemKey, reloadKey, autoPlay]);

  // Refresh history markers quietly when the player closes (libraryVersion changes).
  useEffect(() => {
    if (!detail) return;
    let cancelled = false;
    call<Page<WatchHistory>>('history_list', { page: 1, pageSize: 200 })
      .then((p) => {
        if (cancelled) return;
        setHist(p.items.find((x) => x.item.site_id === siteId && x.item.key === itemKey) ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [libraryVersion, detail, siteId, itemKey]);

  const lines = detail?.lines ?? [];
  const line = lines[selectedLine] ?? null;
  const episodes = line?.episodes ?? [];

  const initialPos = useCallback(
    (li: number, ei: number): number => {
      if (!hist) return 0;
      if (hist.line_index !== li || hist.episode_index !== ei) return 0;
      if (!(hist.position_sec > 0)) return 0;
      if (isFinished(hist.position_sec, hist.duration_sec)) return 0;
      return hist.position_sec;
    },
    [hist],
  );

  const play = useCallback(
    (li: number, ei: number) => {
      if (!item || !detail) return;
      if (!detail.lines[li] || !detail.lines[li].episodes[ei]) return;
      openPlayer({
        kind: 'vod',
        item,
        lineIndex: li,
        episodeIndex: ei,
        startPosition: initialPos(li, ei),
        detail,
      });
    },
    [item, detail, initialPos, openPlayer],
  );

  const toggleFavorite = async () => {
    if (!item || favBusy) return;
    setFavBusy(true);
    try {
      const res = await call<{ favorited: boolean; favorite?: Favorite }>('favorite_toggle', {
        targetType: 'vod',
        itemKey: item.key,
        title: item.title,
        coverUrl: item.cover_url,
        siteKey: item.site_key,
        siteId: item.site_id,
        sourceId: item.source_id,
        subtitle: item.remarks,
      });
      setFavorited(Boolean(res.favorited));
      bumpLibrary();
      toast(res.favorited ? '已加入收藏' : '已取消收藏', res.favorited ? 'success' : 'info');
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

  const resumePos = initialPos(selectedLine, selectedEpisode);
  const currentEp = episodes[selectedEpisode] ?? null;
  const histMatchesSel = Boolean(hist && hist.line_index === selectedLine && hist.episode_index === selectedEpisode);
  const playLabel = resumePos > 0 ? `继续播放 · ${formatTime(resumePos)}` : episodes.length > 1 && currentEp ? `播放 · ${currentEp.name}` : '播放';
  const altSources = item.alt_sources ?? [];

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
              <span className="chip">{item.site_name || item.site_key}</span>
              {altSources.length > 0 && (
                <span className="chip">
                  <Layers size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
                  {altSources.length + 1} 个来源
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
                onClick={() => play(selectedLine, selectedEpisode)}
              >
                <Play size={19} fill="currentColor" />
                {playLabel}
              </button>
              <button
                type="button"
                className="btn btn-soft btn-lg"
                data-focusable
                disabled={favBusy}
                style={favorited ? { color: 'var(--accent)' } : undefined}
                onClick={() => void toggleFavorite()}
              >
                <Heart size={18} fill={favorited ? 'currentColor' : 'none'} />
                {favorited ? '已收藏' : '收藏'}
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

        <div className="detail-section">
          <div className="detail-section-head">
            <h3>
              选集
              <small>
                {lines.length > 0
                  ? `${lines.length} 条线路 · ${line?.name ?? ''} ${episodes.length} 集`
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
              description="该影片没有返回可播放的线路，可以尝试切换其他来源或稍后重试。"
              actions={
                <button type="button" className="btn btn-soft" data-focusable onClick={() => setReloadKey((k) => k + 1)}>
                  <RefreshCw size={15} />
                  重新加载
                </button>
              }
            />
          ) : (
            <>
              {lines.length > 1 && (
                <div className="line-tabs" role="tablist" aria-label="播放线路">
                  {lines.map((l, i) => (
                    <button
                      key={`${l.name}:${i}`}
                      type="button"
                      role="tab"
                      aria-selected={i === selectedLine}
                      className={`line-tab${i === selectedLine ? ' is-active' : ''}`}
                      data-focusable
                      onClick={() => {
                        setSelectedLine(i);
                        setSelectedEpisode(0);
                      }}
                    >
                      {l.name || `线路 ${i + 1}`}
                      <small>{l.episodes.length}</small>
                    </button>
                  ))}
                </div>
              )}
              {episodes.length === 0 ? (
                <StateView kind="empty" compact title="该线路没有剧集" description="请切换其他线路查看。" />
              ) : (
                <div className="episode-grid">
                  {episodes.map((ep, ei) => {
                    const isCurrent = Boolean(hist && hist.line_index === selectedLine && hist.episode_index === ei);
                    const isActive = ei === selectedEpisode;
                    const pct = isCurrent && hist && hist.duration_sec > 0 ? Math.round(progressRatio(hist.position_sec, hist.duration_sec) * 100) : 0;
                    return (
                      <button
                        key={`${ep.name}:${ei}`}
                        type="button"
                        className={`episode-btn${isActive ? ' is-active' : ''}${isCurrent ? ' is-current' : ''}`}
                        data-focusable
                        title={ep.name}
                        onClick={() => {
                          setSelectedLine(selectedLine);
                          setSelectedEpisode(ei);
                          if (!detail.lines[selectedLine]?.episodes[ei]) return;
                          openPlayer({
                            kind: 'vod',
                            item,
                            lineIndex: selectedLine,
                            episodeIndex: ei,
                            startPosition: initialPos(selectedLine, ei),
                            detail,
                          });
                        }}
                      >
                        <span>{ep.name || `第 ${ei + 1} 集`}</span>
                        {pct > 0 && <i className="ep-bar" style={{ width: `${Math.max(4, Math.min(100, pct))}%` }} />}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {altSources.length > 0 && (
          <div className="detail-section">
            <div className="detail-section-head">
              <h3>
                其他来源
                <small>{altSources.length} 个可用来源 · 当前线路不可用时可切换</small>
              </h3>
            </div>
            <div className="alt-list">
              {altSources.map((ref, i) => (
                <button
                  key={`${ref.site_id}:${ref.item_key}:${i}`}
                  type="button"
                  className="alt-item"
                  data-focusable
                  onClick={() => navigate({ name: 'detail', siteId: ref.site_id, itemKey: ref.item_key })}
                >
                  <Layers size={16} />
                  <span className="alt-title">{item.title}</span>
                  <span className="alt-site">
                    {ref.site_name || `站点 ${ref.site_id}`}
                    {ref.source_name ? ` · ${ref.source_name}` : ''}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {extOpen && (
        <ExternalLaunch
          item={item}
          lineIndex={selectedLine}
          episodeIndex={selectedEpisode}
          episodeName={currentEp?.name}
          positionSec={resumePos}
          onLaunched={() => {
            bumpLibrary();
          }}
          onUseBuiltIn={() => {
            setExtOpen(false);
            play(selectedLine, selectedEpisode);
          }}
          onClose={() => setExtOpen(false)}
        />
      )}
    </div>
  );
}
