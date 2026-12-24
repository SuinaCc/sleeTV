import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Check, ChevronDown, ChevronLeft, Database, Globe, Minus, Square, X } from 'lucide-react';
import { isTauri } from '../lib/ipc';
import { focusElement } from '../lib/spatial';
import { useStore } from '../store';

interface TopPopoverProps {
  anchorRef: RefObject<HTMLDivElement | null>;
  open: boolean;
  onClose: () => void;
  title: string;
  width?: number;
  children: ReactNode;
}

function TopPopover({ anchorRef, open, onClose, title, width = 300, children }: TopPopoverProps) {
  const popRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const anchor = anchorRef.current;
    if (!anchor) return;
    const update = () => {
      const r = anchor.getBoundingClientRect();
      setPos({ top: r.bottom + 8, right: Math.max(10, window.innerWidth - r.right) });
    };
    update();
    window.addEventListener('resize', update);
    const t = window.setTimeout(() => {
      const scope = popRef.current;
      if (!scope) return;
      const items = Array.from(scope.querySelectorAll<HTMLElement>('[data-focusable]'));
      const target =
        items.find((i) => i.getAttribute('aria-selected') === 'true') ??
        items.find((i) => i.hasAttribute('data-autofocus')) ??
        items[0];
      if (target) focusElement(target, { scroll: false });
    }, 25);
    return () => {
      window.removeEventListener('resize', update);
      window.clearTimeout(t);
    };
  }, [open, anchorRef]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        const anchor = anchorRef.current;
        onClose();
        anchor?.querySelector<HTMLElement>('button')?.focus();
      }
    };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onDown, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onDown, true);
    };
  }, [open, onClose, anchorRef]);

  if (!open || !pos) return null;
  return createPortal(
    <div
      ref={popRef}
      className="popover"
      role="menu"
      aria-label={title}
      data-focus-scope
      style={{ position: 'fixed', top: pos.top, right: pos.right, width, maxWidth: 'calc(100vw - 20px)' }}
    >
      <div className="popover-title">{title}</div>
      {children}
    </div>,
    document.body,
  );
}

export function TopBar() {
  const {
    canGoBack,
    back,
    route,
    navigate,
    replace,
    activeSource,
    activeSite,
    sources,
    enabledSites,
    setActiveSource,
    setActiveSite,
  } = useStore();
  const [menu, setMenu] = useState<'source' | 'site' | null>(null);
  const sourceAnchor = useRef<HTMLDivElement>(null);
  const siteAnchor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenu(null);
  }, [route]);

  const closeMenu = (refocus: boolean) => {
    const anchor = menu === 'source' ? sourceAnchor.current : siteAnchor.current;
    setMenu(null);
    if (refocus) anchor?.querySelector<HTMLElement>('button')?.focus();
  };

  const win = () => {
    try {
      return getCurrentWindow();
    } catch {
      return null;
    }
  };
  const minimize = () => {
    if (isTauri) win()?.minimize().catch(() => {});
  };
  const toggleMaximize = () => {
    if (isTauri) win()?.toggleMaximize().catch(() => {});
  };
  const close = () => {
    if (isTauri) win()?.close().catch(() => {});
  };

  return (
    <header className="topbar" data-focus-skip>
      <div className="topbar-drag" data-tauri-drag-region onDoubleClick={toggleMaximize} />
      {canGoBack && (
        <button type="button" className="icon-btn glass topbar-back" onClick={back} aria-label="返回" title="返回 (Alt+←)">
          <ChevronLeft size={20} />
        </button>
      )}
      <div className="topbar-spacer" />

      <div className="popover-anchor" ref={sourceAnchor}>
        <button
          type="button"
          className="pill"
          aria-haspopup="menu"
          aria-expanded={menu === 'source'}
          title="切换配置源"
          onClick={() => setMenu((m) => (m === 'source' ? null : 'source'))}
        >
          <Database size={14} className="lead" />
          <span className="pill-name">{activeSource ? activeSource.name : '未配置内容源'}</span>
          <ChevronDown size={14} className="pill-caret" />
        </button>
        <TopPopover anchorRef={sourceAnchor} open={menu === 'source'} onClose={() => closeMenu(false)} title="配置源" width={320}>
          {sources.length === 0 ? (
            <div className="popover-empty">还没有配置源，导入一个配置文件即可开始。</div>
          ) : (
            sources.map((s) => (
              <button
                key={s.id}
                type="button"
                role="menuitemradio"
                aria-checked={s.id === activeSource?.id}
                aria-selected={s.id === activeSource?.id}
                className="popover-item"
                data-focusable
                disabled={!s.enabled}
                onClick={async () => {
                  setMenu(null);
                  await setActiveSource(s.id);
                  siteAnchor.current?.querySelector<HTMLElement>('button')?.focus();
                }}
              >
                <span
                  className={`dot ${
                    !s.enabled ? '' : s.parse_status === 'ok' ? 'ok' : s.parse_status === 'partial' ? 'warn' : 'err'
                  }`}
                />
                <span className="grow">
                  <b>{s.name}</b>
                  <small>
                    {s.site_count} 个站点{s.enabled ? '' : ' · 已停用'}
                  </small>
                </span>
                {s.id === activeSource?.id ? <Check size={16} className="check" /> : null}
              </button>
            ))
          )}
          <div className="popover-sep" />
          <button
            type="button"
            role="menuitem"
            className="popover-item"
            data-focusable
            onClick={() => {
              setMenu(null);
              navigate({ name: 'sources' });
            }}
          >
            <Database size={15} />
            <span className="grow">
              <b>管理配置源…</b>
            </span>
          </button>
        </TopPopover>
      </div>

      <div className="popover-anchor" ref={siteAnchor}>
        <button
          type="button"
          className="pill"
          aria-haspopup="menu"
          aria-expanded={menu === 'site'}
          title="切换站点"
          disabled={enabledSites.length === 0}
          onClick={() => setMenu((m) => (m === 'site' ? null : 'site'))}
        >
          <Globe size={14} className="lead" />
          <span className="pill-name">{activeSite ? activeSite.name : '无可用站点'}</span>
          <ChevronDown size={14} className="pill-caret" />
        </button>
        <TopPopover anchorRef={siteAnchor} open={menu === 'site'} onClose={() => closeMenu(false)} title="站点" width={320}>
          {enabledSites.length === 0 ? (
            <div className="popover-empty">当前配置源没有启用的站点，请到「配置源」启用或刷新。</div>
          ) : (
            enabledSites.map((site) => (
              <button
                key={site.id}
                type="button"
                role="menuitemradio"
                aria-checked={site.id === activeSite?.id}
                aria-selected={site.id === activeSite?.id}
                className="popover-item"
                data-focusable
                onClick={async () => {
                  setMenu(null);
                  await setActiveSite(site.id);
                  if (route.name === 'browse') {
                    replace({ name: 'browse', siteId: site.id });
                  }
                  siteAnchor.current?.querySelector<HTMLElement>('button')?.focus();
                }}
              >
                <span className={`dot ${!site.available ? 'warn' : 'ok'}`} />
                <span className="grow">
                  <b>{site.name}</b>
                  <small>
                    {site.key}
                    {site.available ? '' : ' · 暂不可用'}
                  </small>
                </span>
                {site.id === activeSite?.id ? <Check size={16} className="check" /> : null}
              </button>
            ))
          )}
        </TopPopover>
      </div>

      {isTauri && (
        <>
          <div className="pill-divider" />
          <div className="win-controls">
            <button type="button" className="win-btn" onClick={minimize} aria-label="最小化" title="最小化">
              <Minus size={16} />
            </button>
            <button type="button" className="win-btn" onClick={toggleMaximize} aria-label="最大化" title="最大化 / 还原">
              <Square size={13} />
            </button>
            <button type="button" className="win-btn close" onClick={close} aria-label="关闭" title="关闭">
              <X size={17} />
            </button>
          </div>
        </>
      )}
    </header>
  );
}
