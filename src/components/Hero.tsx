import { useCallback, useEffect, useRef, useState } from 'react';
import { BookmarkCheck, BookmarkPlus, ChevronLeft, ChevronRight, Info, Play } from 'lucide-react';
import { usePoster } from '../lib/poster';
import { posterInitial, tintClass } from '../lib/format';
import type { MediaItem } from '../types';

/** Dwell time per slide (must match the --hero-dwell custom property in layout.css). */
const SLIDE_MS = 7000;

/**
 * Visual layer of one slide.
 *
 * Two layouts, picked from what the source actually provides:
 * - A dedicated wide backdrop (`vod_pic_slide`) fills the hero edge to edge.
 * - Sources that only expose a small portrait cover get a soft ambient fill
 *   (the cover blurred heavily, like Apple TV's ambient art) behind a crisp,
 *   un-stretched poster card. Stretching a 200px cover across a 1600px hero
 *   was what made the old billboard look blurry.
 */
function HeroArt({ item, active }: { item: MediaItem; active: boolean }) {
  const wideUrl = (item.backdrop_url || '').trim();
  const coverUrl = (item.cover_url || '').trim();
  const hasWide = Boolean(wideUrl && wideUrl !== coverUrl);
  const ambientUrl = hasWide ? wideUrl : coverUrl;
  const ambient = usePoster(ambientUrl, item.site_id);
  const poster = usePoster(hasWide ? '' : coverUrl, item.site_id);

  if (!ambient.src || ambient.error) {
    if (ambient.loading) {
      return <div className="hero-media is-ambient" style={{ backgroundImage: 'none' }} />;
    }
    return (
      <div className={`hero-media hero-fallback ${tintClass(item.title)}`}>
        <span className="hero-glyph">{posterInitial(item.title)}</span>
      </div>
    );
  }

  return (
    <>
      <div
        className={`hero-media ${hasWide ? 'is-wide' : 'is-ambient'}`}
        style={{ backgroundImage: `url(${JSON.stringify(ambient.src)})` }}
      />
      {!hasWide && poster.src && !poster.error ? (
        <div className={`hero-poster-wrap${active ? ' is-active' : ''}`} aria-hidden="true">
          <img className="hero-poster" src={poster.src} alt="" draggable={false} />
        </div>
      ) : null}
    </>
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
  const [hovering, setHovering] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const count = items.length;

  useEffect(() => {
    setIndex((i) => (i < count ? i : 0));
  }, [count]);

  const goTo = useCallback(
    (next: number) => {
      if (count < 1) return;
      setIndex(((next % count) + count) % count);
    },
    [count],
  );
  const goPrev = useCallback(() => goTo(index - 1), [goTo, index]);
  const goNext = useCallback(() => goTo(index + 1), [goTo, index]);

  // Auto-advance; pauses while hovered, focused or when the user prefers reduced motion.
  useEffect(() => {
    if (count < 2 || paused) return;
    if (document.documentElement.dataset.reduceMotion === 'true') return;
    const t = window.setTimeout(() => {
      setIndex((i) => (i + 1) % count);
    }, SLIDE_MS);
    return () => window.clearTimeout(t);
  }, [count, paused, index]);

  if (!count) return null;
  const safeIndex = Math.min(index, count - 1);
  const item = items[safeIndex];
  const id = `${item.site_id}:${item.key}`;
  const favorited = Boolean(isFavorited?.(item));
  const autoplay = count > 1 && !paused && document.documentElement.dataset.reduceMotion !== 'true';

  return (
    <section
      ref={sectionRef}
      className={`hero${paused ? ' is-paused' : ''}${hovering ? ' is-hovering' : ''}`}
      aria-roledescription="carousel"
      aria-label="精选推荐"
      tabIndex={-1}
      onPointerEnter={() => {
        setHovering(true);
        setPaused(true);
      }}
      onPointerLeave={() => {
        setHovering(false);
        setPaused(false);
      }}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          goNext();
        }
      }}
    >
      {items.map((it, i) => (
        <div
          key={`${it.site_id}:${it.key}`}
          className={`hero-slide${i === safeIndex ? ' is-active' : ''}`}
          aria-hidden={i !== safeIndex}
        >
          <HeroArt item={it} active={i === safeIndex} />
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

      {count > 1 && (
        <div className="hero-controls">
          <button
            type="button"
            className="hero-arrow"
            data-focusable
            aria-label="上一个推荐"
            title="上一个"
            onClick={goPrev}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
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
              >
                {i === safeIndex && autoplay ? (
                  <span
                    key={`fill-${safeIndex}`}
                    className="hero-dot-fill"
                    style={{ animationDuration: `${SLIDE_MS}ms` }}
                  />
                ) : null}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="hero-arrow"
            data-focusable
            aria-label="下一个推荐"
            title="下一个"
            onClick={goNext}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
