import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

export interface ShelfProps {
  title: ReactNode;
  subtitle?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  children: ReactNode;
}

export function Shelf({ title, subtitle, actionLabel, onAction, children }: ShelfProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () => {
      setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, [children]);

  return (
    <section className="shelf">
      <div className="shelf-head">
        <div className="shelf-title">
          {title}
          {subtitle ? <small>{subtitle}</small> : null}
        </div>
        {onAction && actionLabel ? (
          <button type="button" className="shelf-action" data-focusable onClick={onAction}>
            {actionLabel}
            <ChevronRight size={15} />
          </button>
        ) : null}
      </div>
      <div className="shelf-track no-scrollbar" data-shelf ref={trackRef}>
        {children}
      </div>
      <div className={`shelf-fade${canRight ? ' show' : ''}`} aria-hidden="true" />
    </section>
  );
}
