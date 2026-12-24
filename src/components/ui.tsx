import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  AlertTriangle,
  AppWindow,
  Check,
  CheckCircle2,
  Copy,
  Film,
  Info,
  Inbox,
  PlugZap,
  Search,
  WifiOff,
  X,
} from 'lucide-react';
import { focusElement } from '../lib/spatial';
import { useStore } from '../store';

// ---------------------------------------------------------------------------
// Modal
// ---------------------------------------------------------------------------
export interface ModalProps {
  title: ReactNode;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'default' | 'wide' | 'narrow';
  closable?: boolean;
  top?: boolean;
  style?: CSSProperties;
}

export function Modal({ title, icon, onClose, children, footer, size = 'default', closable = true, top, style }: ModalProps) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const scope = scopeRef.current;
      if (!scope) return;
      const auto =
        scope.querySelector<HTMLElement>('.modal-body [data-autofocus]') ??
        scope.querySelector<HTMLElement>('.modal-foot [data-autofocus]') ??
        scope.querySelector<HTMLElement>('[data-autofocus]') ??
        scope.querySelector<HTMLElement>('.modal-body [data-focusable], .modal-foot [data-focusable]') ??
        scope.querySelector<HTMLElement>('[data-focusable]');
      if (auto) focusElement(auto, { scroll: false });
    }, 30);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!closable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, closable]);

  return (
    <div
      className={`modal-root${top ? ' top' : ''}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && closable) onClose();
      }}
    >
      <div
        ref={scopeRef}
        className={`modal-card${size !== 'default' ? ` ${size}` : ''}`}
        role="dialog"
        aria-modal="true"
        data-focus-scope
        style={style}
      >
        <div className="modal-head">
          {icon}
          <h3>{title}</h3>
          {closable && (
            <button type="button" className="icon-btn" data-focusable onClick={onClose} aria-label="关闭">
              <X size={18} />
            </button>
          )}
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Confirm dialog host
// ---------------------------------------------------------------------------
export function ConfirmHost() {
  const { confirmOpts, resolveConfirm } = useStore();
  if (!confirmOpts) return null;
  const o = confirmOpts;
  return (
    <Modal
      size="narrow"
      title={o.title}
      icon={
        <div className={`state-icon ${o.danger ? 'error' : 'accent'}`} style={{ width: 34, height: 34, borderRadius: 10, marginBottom: 0 }}>
          {o.danger ? <AlertTriangle size={17} /> : <Info size={17} />}
        </div>
      }
      onClose={() => resolveConfirm(false)}
      footer={
        <>
          <button
            type="button"
            className="btn btn-soft"
            data-focusable
            data-autofocus={o.danger ? 'true' : undefined}
            onClick={() => resolveConfirm(false)}
          >
            {o.cancelText ?? '取消'}
          </button>
          <button
            type="button"
            className={`btn ${o.danger ? 'btn-danger' : 'btn-primary'}`}
            data-focusable
            data-autofocus={o.danger ? undefined : 'true'}
            onClick={() => resolveConfirm(true)}
          >
            {o.confirmText ?? '确定'}
          </button>
        </>
      }
    >
      <p className="confirm-text">{o.message}</p>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Toast host
// ---------------------------------------------------------------------------
export function ToastHost() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;
  return (
    <div className="toast-host" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`} onClick={() => dismissToast(t.id)}>
          {t.kind === 'success' ? (
            <CheckCircle2 size={17} />
          ) : t.kind === 'error' ? (
            <AlertTriangle size={17} />
          ) : (
            <Info size={17} />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Switch / Segmented / Spinner
// ---------------------------------------------------------------------------
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="switch"
      data-focusable
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
    />
  );
}

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Tooltip / accessible name; required when the label omits visible text. */
  title?: string;
  autofocus?: boolean;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  compact,
}: {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (v: T) => void;
  ariaLabel?: string;
  compact?: boolean;
}) {
  return (
    <div className={`segmented${compact ? ' is-compact' : ''}`} role="tablist" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          aria-label={o.title}
          title={o.title}
          className={value === o.value ? 'is-active' : ''}
          data-focusable
          data-autofocus={o.autofocus ? 'true' : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Spinner({ small }: { small?: boolean }) {
  return <span className={`spinner${small ? ' sm' : ''}`} aria-label="加载中" />;
}

// ---------------------------------------------------------------------------
// State views (empty / error / network / source-invalid / external-missing)
// ---------------------------------------------------------------------------
export type StateKind = 'empty' | 'error' | 'network' | 'source-invalid' | 'external-missing' | 'search';

export interface StateViewProps {
  kind: StateKind;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
}

export function StateView({ kind, title, description, actions, compact }: StateViewProps) {
  let icon: ReactNode;
  let tone = '';
  switch (kind) {
    case 'error':
      icon = <AlertTriangle size={28} />;
      tone = 'error';
      break;
    case 'network':
      icon = <WifiOff size={28} />;
      tone = 'warn';
      break;
    case 'source-invalid':
      icon = <PlugZap size={28} />;
      tone = 'warn';
      break;
    case 'external-missing':
      icon = <AppWindow size={28} />;
      tone = 'accent';
      break;
    case 'search':
      icon = <Search size={28} />;
      tone = 'accent';
      break;
    case 'empty':
    default:
      icon = <Inbox size={28} />;
      tone = '';
      break;
  }
  return (
    <div className={`state-view${compact ? ' compact' : ''}`}>
      <div className={`state-icon ${tone}`}>{icon}</div>
      <div className="state-title">{title}</div>
      {description && <div className="state-desc">{description}</div>}
      {actions && <div className="state-actions">{actions}</div>}
    </div>
  );
}

export function PosterSkeletons({ count = 12 }: { count?: number }) {
  return (
    <div className="poster-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div className="poster-skeleton" key={i}>
          <div className="skeleton" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line short" />
        </div>
      ))}
    </div>
  );
}

export function LoadingBlock({ label }: { label?: string }) {
  return (
    <div className="state-view compact">
      <Spinner />
      {label && <div className="state-desc">{label}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Copy button
// ---------------------------------------------------------------------------
export function CopyButton({ text, label = '复制' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        /* ignore */
      }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <button type="button" className="btn btn-soft btn-sm" data-focusable onClick={onCopy}>
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? '已复制' : label}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Tiny decorative avatar for confirm/empty states
// ---------------------------------------------------------------------------
export function EmptyFilmIcon() {
  return <Film size={28} />;
}
