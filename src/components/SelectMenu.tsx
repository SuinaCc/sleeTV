import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { focusElement } from '../lib/spatial';

export interface SelectMenuOption {
  value: string;
  label: string;
  hint?: string;
}

export interface SelectMenuProps {
  value: string;
  options: SelectMenuOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  /** Optional id for the trigger (lets a `<label htmlFor>` point at it). */
  id?: string;
  /** Trigger button class name. */
  className?: string;
  /** Optional heading shown at the top of the popup. */
  title?: string;
  /** Leading icon inside the trigger. */
  leading?: ReactNode;
  /** Minimum popup width (px). Defaults to the trigger width. */
  menuWidth?: number;
  disabled?: boolean;
  /** Align the popup to the end (right) edge of the trigger. */
  align?: 'start' | 'end';
  /** Mark the trigger as the page's initial focus target. */
  autoFocus?: boolean;
}

interface MenuPos {
  left: number;
  width: number;
  top: number | null;
  bottom: number | null;
}

const MENU_GAP = 6;
const VIEWPORT_MARGIN = 12;

/**
 * Custom dropdown that replaces the native `<select>` popup, which renders
 * with the OS light theme and clashes with the dark cinema UI. Portal-based,
 * keyboard/spatial-navigation friendly and styled with tokens only.
 */
export function SelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  id,
  className,
  title,
  leading,
  menuWidth,
  disabled,
  align = 'start',
  autoFocus,
}: SelectMenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<MenuPos | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const trigger = triggerRef.current;
    if (!trigger) return;
    const update = () => {
      const r = trigger.getBoundingClientRect();
      const minW = Math.max(menuWidth ?? 0, r.width);
      const width = Math.min(minW, window.innerWidth - VIEWPORT_MARGIN * 2);
      let left = align === 'end' ? r.right - width : r.left;
      left = Math.max(VIEWPORT_MARGIN, Math.min(left, window.innerWidth - width - VIEWPORT_MARGIN));
      const below = window.innerHeight - r.bottom - MENU_GAP - VIEWPORT_MARGIN;
      const above = r.top - MENU_GAP - VIEWPORT_MARGIN;
      // Flip above the trigger when there is clearly not enough room below.
      const flip = below < 200 && above > below;
      setPos({
        left,
        width,
        top: flip ? null : r.bottom + MENU_GAP,
        bottom: flip ? window.innerHeight - r.top + MENU_GAP : null,
      });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    const t = window.setTimeout(() => {
      const scope = menuRef.current;
      if (!scope) return;
      const items = Array.from(scope.querySelectorAll<HTMLElement>('[data-focusable]'));
      const target = items.find((i) => i.getAttribute('aria-selected') === 'true') ?? items[0];
      if (target) focusElement(target, { scroll: false });
    }, 25);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      window.clearTimeout(t);
    };
  }, [open, align, menuWidth]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close(true);
      }
    };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      close(false);
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onDown, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onDown, true);
    };
  }, [open, close]);

  const pick = (next: string) => {
    onChange(next);
    close(true);
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={className ? `select-menu-trigger ${className}` : 'select-menu-trigger'}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        title={title ?? ariaLabel}
        disabled={disabled}
        data-focusable
        data-autofocus={autoFocus ? 'true' : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {leading}
        <span className="select-menu-value">{selected?.label ?? ''}</span>
        <ChevronDown size={14} className="select-menu-caret" aria-hidden="true" />
      </button>
      {open && pos
        ? createPortal(
            <div
              ref={menuRef}
              className="select-menu-pop"
              role="listbox"
              aria-label={ariaLabel}
              data-focus-scope
              style={{
                left: pos.left,
                width: pos.width,
                top: pos.top ?? undefined,
                bottom: pos.bottom ?? undefined,
              }}
            >
              {title ? <div className="select-menu-title">{title}</div> : null}
              {options.map((o) => {
                const on = o.value === value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="option"
                    aria-selected={on}
                    className={`select-menu-item${on ? ' is-active' : ''}`}
                    data-focusable
                    onClick={() => pick(o.value)}
                  >
                    <span className="select-menu-item-label">{o.label}</span>
                    {o.hint ? <small className="select-menu-item-hint">{o.hint}</small> : null}
                    {on ? <Check size={15} className="select-menu-check" aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
