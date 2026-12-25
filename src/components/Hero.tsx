import { useEffect, useState } from 'react';
import { BookmarkCheck, BookmarkPlus, Info, Play } from 'lucide-react';
import { usePoster } from '../lib/poster';
import { posterInitial, tintClass } from '../lib/format';
import type { MediaItem } from '../types';

function HeroBackdrop({ item }: { item: MediaItem }) {
  const url = item.backdrop_url || item.cover_url;
  const { src, loading, error } = usePoster(url, item.site_id);
  if (src && !error) {
    return <div className="hero-media" style={{ backgroundImage: `url(${JSON.stringify(src)})` }} />;
  }
  if (loading) {
    return <div className="hero-media" style={{ backgroundImage: 'none' }} />;
  }
  return (
    <div className={`hero-media hero-fallback ${tintClass(item.title)}`}>
      <span className="hero-glyph">{posterInitial(item.title)}</span>
    </div>
  );
}

export interface HeroProps {
  items: MediaItem[];
  onPlay: (item: MediaItem) => void;
  onDetails: (item: MediaItem) => void;
  /** Whether a work is already in the user's 片单. */
  isFavorited?: (item: MediaItem) => boolean;
  /** Add/remove the current work from 片单. */
  onToggleFavorite?: (item: MediaItem) => void;
}

export function Hero({ items, onPlay, onDetails, isFavorited, onToggleFavorite }: HeroProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setIndex((i) => (i < items.length ? i : 0));
  }, [items.length]);

  useEffect(() => {
    if (items.length < 2 || paused) return;
    if (document.documentElement.dataset.reduceMotion === 'true') return;
    const t = window.setInterval(() => {
      setIndex((i) => (i + 1) % items.length);
    }, 8500);
    return () => window.clearInterval(t);
  }, [items.length, paused, index]);

  if (!items.length) return null;
  const safeIndex = Math.min(index, items.length - 1);
  const item = items[safeIndex];
  const id = `${item.site_id}:${item.key}`;
  const favorited = Boolean(isFavorited?.(item));

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="精选推荐"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      {items.map((it, i) => (
        <div
          key={`${it.site_id}:${it.key}`}
          className={`hero-slide${i === safeIndex ? ' is-active' : ''}`}
          aria-hidden={i !== safeIndex}
        >
          <HeroBackdrop item={it} />
          <div className="hero-scrim" />
          <div className="hero-scrim-bottom" />
        </div>
      ))}

      <div className="hero-content" key={id}>
        <div className="hero-badges">
          {item.category ? <span className="hero-badge">{item.category}</span> : null}
          {item.year ? <span className="hero-badge">{item.year}</span> : null}
          {item.area ? <span className="hero-badge">{item.area}</span> : null}
          {item.remarks ? <span className="hero-badge">{item.remarks}</span> : null}
        </div>
        <h1 className="hero-title">{item.title}</h1>
        {item.description ? <p className="hero-desc">{item.description}</p> : null}
        <div className="hero-actions">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            data-focusable
            data-autofocus
            onClick={() => onPlay(item)}
          >
            <Play size={19} fill="currentColor" />
            播放
          </button>
          {onToggleFavorite && (
            <button
              type="button"
              className={`btn btn-glass btn-lg${favorited ? ' is-active' : ''}`}
              data-focusable
              aria-pressed={favorited}
              onClick={() => onToggleFavorite(item)}
            >
              {favorited ? <BookmarkCheck size={19} /> : <BookmarkPlus size={19} />}
              {favorited ? '已在片单' : '加入片单'}
            </button>
          )}
          <button type="button" className="btn btn-glass btn-lg" data-focusable onClick={() => onDetails(item)}>
            <Info size={19} />
            详情
          </button>
        </div>
      </div>

      {items.length > 1 && (
        <div className="hero-dots" role="tablist" aria-label="推荐轮播">
          {items.map((it, i) => (
            <button
              key={`${it.site_id}:${it.key}:${i}`}
              type="button"
              role="tab"
              aria-selected={i === safeIndex}
              aria-label={`第 ${i + 1} 个推荐`}
              className={`hero-dot${i === safeIndex ? ' is-active' : ''}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
