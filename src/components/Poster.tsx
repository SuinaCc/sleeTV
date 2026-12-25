import { useEffect, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AlertTriangle, Film, Layers, Play, Search } from 'lucide-react';
import { usePoster } from '../lib/poster';
import { cancelDetailPrefetch, prefetchDetail } from '../lib/detailPrefetch';
import { clamp, posterInitial, tintClass } from '../lib/format';
import type { MediaItem } from '../types';

export function tiltAllowed(): boolean {
  if (typeof document === 'undefined') return false;
  const h = document.documentElement;
  if (h.dataset.reduceMotion === 'true' || h.dataset.perf === 'true') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  return true;
}

export function handleTiltMove(e: ReactPointerEvent<HTMLElement>): void {
  if (e.pointerType !== 'mouse' || !tiltAllowed()) return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return;
  const px = clamp((e.clientX - r.left) / r.width, 0, 1);
  const py = clamp((e.clientY - r.top) / r.height, 0, 1);
  el.style.setProperty('--tilt-x', (px * 2 - 1).toFixed(3));
  el.style.setProperty('--tilt-y', (py * 2 - 1).toFixed(3));
  el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
  el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
}

export function handleTiltLeave(e: ReactPointerEvent<HTMLElement>): void {
  const el = e.currentTarget;
  el.style.setProperty('--tilt-x', '0');
  el.style.setProperty('--tilt-y', '0');
  el.style.setProperty('--mx', '50%');
  el.style.setProperty('--my', '50%');
}

export function DegradedPoster({ title, wide }: { title: string; wide?: boolean }) {
  return (
    <div className={`degraded-poster ${tintClass(title)}`} aria-hidden="true">
      {!wide && <Film size={22} />}
      <span className="degraded-initial">{posterInitial(title)}</span>
    </div>
  );
}

/**
 * Renders the local cached poster for a media item: skeleton while loading,
 * degraded gradient with the title initial when the remote image is missing
 * or fails to load.
 */
export function PosterMedia({
  url,
  siteId,
  title,
  wide,
}: {
  url: string;
  siteId?: number;
  title: string;
  wide?: boolean;
}) {
  const { src, loading, error } = usePoster(url, siteId);
  const [loaded, setLoaded] = useState(false);
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setImgErr(false);
  }, [src]);

  if (!src || error || imgErr) {
    if (loading) {
      return <div className="skeleton" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit' }} aria-hidden="true" />;
    }
    return <DegradedPoster title={title} wide={wide} />;
  }

  return (
    <>
      {!loaded && (
        <div className="skeleton" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit' }} aria-hidden="true" />
      )}
      <img
        className={`${wide ? 'wide-img' : 'poster-img'}${loaded ? ' is-loaded' : ''}`}
        src={src}
        alt=""
        draggable={false}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setImgErr(true)}
      />
    </>
  );
}

export interface PosterCardProps {
  item: MediaItem;
  onOpen: (item: MediaItem) => void;
  showSource?: boolean;
  autoFocus?: boolean;
  /** 0..1 watch progress shown as a bar at the bottom of the poster. */
  progress?: number;
  /** Overrides item.remarks as the badge text. */
  badge?: string;
}

export function PosterCard({ item, onOpen, showSource, autoFocus, progress, badge }: PosterCardProps) {
  const remarks = badge ?? item.remarks;
  const subParts = [item.year, showSource ? item.site_name : item.category].filter(
    (x): x is string => typeof x === 'string' && x.trim().length > 0,
  );
  const altCount = (item.alt_sources?.length ?? 0) + 1;
  const ratio = progress !== undefined ? clamp(progress, 0, 1) : 0;
  return (
    <button
      type="button"
      className="poster-card"
      data-focusable
      data-autofocus={autoFocus ? 'true' : undefined}
      onClick={() => onOpen(item)}
      onFocus={() => prefetchDetail(item)}
      onBlur={() => cancelDetailPrefetch(item)}
      onPointerEnter={() => prefetchDetail(item)}
      onPointerMove={handleTiltMove}
      onPointerLeave={handleTiltLeave}
      aria-label={[item.title, item.year, item.remarks].filter(Boolean).join(' ')}
    >
      <div className="poster-frame">
        <PosterMedia url={item.cover_url} siteId={item.site_id} title={item.title} />
        {remarks ? <span className="poster-badge">{remarks}</span> : null}
        {altCount > 1 ? (
          <span className="poster-topright" title={`可在 ${altCount} 个来源播放`}>
            <Layers size={11} /> {altCount} 个来源
          </span>
        ) : null}
        {ratio > 0 ? (
          <div className="poster-progress">
            <i style={{ width: `${Math.round(Math.max(0.04, ratio) * 100)}%` }} />
          </div>
        ) : null}
        <div className="poster-sheen" />
      </div>
      <div className="poster-meta">
        <div className="poster-title">{item.title}</div>
        {subParts.length > 0 && (
          <div className="poster-sub">
            {subParts.map((p, i) => (
              <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {i > 0 && <span className="sep">·</span>}
                {p}
              </span>
            ))}
          </div>
        )}
      </div>
    </button>
  );
}

export interface WideCardProps {
  item: MediaItem;
  /** Overrides the image url (e.g. a custom backdrop). */
  coverUrl?: string;
  episodeLabel: string;
  timeLabel?: string;
  subLabel?: string;
  progress: number;
  onOpen: () => void;
  autoFocus?: boolean;
  /** The remembered source is no longer available; clicking offers recovery. */
  unavailable?: boolean;
}

export function WideCard({
  item,
  coverUrl,
  episodeLabel,
  timeLabel,
  subLabel,
  progress,
  onOpen,
  autoFocus,
  unavailable,
}: WideCardProps) {
  const ratio = clamp(progress, 0, 1);
  return (
    <button
      type="button"
      className={`wide-card${unavailable ? ' is-unavailable' : ''}`}
      data-focusable
      data-autofocus={autoFocus ? 'true' : undefined}
      onClick={onOpen}
      onPointerMove={handleTiltMove}
      onPointerLeave={handleTiltLeave}
      aria-label={
        unavailable ? `原来源不可用，重新选择来源 ${item.title}` : `继续播放 ${item.title} ${episodeLabel}`
      }
    >
      <div className="wide-frame">
        <PosterMedia
          url={coverUrl ?? (item.backdrop_url || item.cover_url)}
          siteId={item.site_id}
          title={item.title}
          wide
        />
        <div className="wide-fade" />
        <div className="wide-sheen" />
        <div className="wide-play">
          {unavailable ? <Search size={19} /> : <Play size={20} fill="currentColor" />}
        </div>
        {unavailable && (
          <div className="wide-unavailable">
            <AlertTriangle size={13} />
            <span>来源不可用 · 重新选择</span>
          </div>
        )}
        <div className="wide-info">
          <b>{episodeLabel}</b>
          {timeLabel && <small>{timeLabel}</small>}
        </div>
        {ratio > 0 && (
          <div className="wide-progress">
            <i style={{ width: `${Math.round(Math.max(0.03, ratio) * 100)}%` }} />
          </div>
        )}
      </div>
      <div className="wide-meta">
        <div className="wide-title">{item.title}</div>
        <div className="wide-sub">{subLabel ?? item.site_name}</div>
      </div>
    </button>
  );
}
