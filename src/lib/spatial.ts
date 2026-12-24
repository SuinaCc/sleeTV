// Geometry-based spatial navigation (tvOS-style D-pad focus movement).
// Focusable elements opt in with [data-focusable]. Modals / popovers become
// the active scope via [data-focus-scope]; top bar chrome opts out with
// [data-focus-skip].

export type SpatialDir = 'left' | 'right' | 'up' | 'down';

const FOCUSABLE = '[data-focusable]';

function prefersReducedMotion(): boolean {
  if (typeof document === 'undefined') return false;
  if (document.documentElement.dataset.reduceMotion === 'true') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isVisible(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled')) return false;
  if (el.getAttribute('aria-hidden') === 'true') return false;
  const rects = el.getClientRects();
  if (rects.length === 0) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const style = window.getComputedStyle(el);
  if (style.visibility === 'hidden' || style.display === 'none') return false;
  if (el.closest('[aria-hidden="true"]')) return false;
  return true;
}

export function getActiveScope(): HTMLElement {
  const scopes = Array.from(document.querySelectorAll<HTMLElement>('[data-focus-scope]')).filter((el) => isVisible(el));
  return scopes.length ? scopes[scopes.length - 1] : document.body;
}

function getCandidates(scope: HTMLElement): HTMLElement[] {
  const list = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE));
  if (scope.matches(FOCUSABLE)) list.unshift(scope);
  return list.filter((el) => {
    if (!isVisible(el)) return false;
    if (el.closest('[data-focus-skip]')) return false;
    return true;
  });
}

function findScrollParentY(el: HTMLElement): HTMLElement | null {
  let p = el.parentElement;
  while (p && p !== document.body) {
    if (!p.hasAttribute('data-shelf')) {
      const s = window.getComputedStyle(p);
      if (/(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 4) return p;
    }
    p = p.parentElement;
  }
  return null;
}

export function ensureVisible(el: HTMLElement, smooth = true): void {
  const behavior: ScrollBehavior = smooth && !prefersReducedMotion() ? 'smooth' : 'auto';

  // Horizontal shelves centre the focused card when it leaves the comfortable zone.
  const shelf = el.closest<HTMLElement>('[data-shelf]');
  if (shelf) {
    const sr = shelf.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const margin = 48;
    if (er.left < sr.left + margin || er.right > sr.right - margin) {
      const target = shelf.scrollLeft + (er.left - sr.left) - (sr.width - er.width) / 2;
      shelf.scrollTo({ left: Math.max(0, target), behavior });
    }
  }

  // Vertical scrolling inside the page / modal body with padding for the top bar.
  const scroller = findScrollParentY(el);
  if (scroller) {
    const sr = scroller.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const isPage = scroller.classList.contains('page-scroll');
    const topPad = isPage ? 92 : 18;
    const bottomPad = isPage ? 28 : 18;
    if (er.top < sr.top + topPad) {
      scroller.scrollTo({ top: scroller.scrollTop + (er.top - sr.top) - topPad - 10, behavior });
    } else if (er.bottom > sr.bottom - bottomPad) {
      scroller.scrollTo({ top: scroller.scrollTop + (er.bottom - sr.bottom) + bottomPad + 10, behavior });
    }
  } else if (!shelf) {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior });
  }
}

export function focusElement(el: HTMLElement, opts?: { scroll?: boolean; smooth?: boolean }): void {
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
  if (opts?.scroll !== false) ensureVisible(el, opts?.smooth);
}

/** Focus the preferred control (or first) inside a scope. */
export function focusInScope(scope?: HTMLElement): boolean {
  const s = scope ?? getActiveScope();
  const cands = getCandidates(s);
  if (!cands.length) return false;
  const preferred = cands.find((el) => el.hasAttribute('data-autofocus')) ?? cands[0];
  focusElement(preferred, { scroll: false });
  // Scroll only if it is outside the visible viewport region.
  const r = preferred.getBoundingClientRect();
  if (r.top < 0 || r.bottom > window.innerHeight || r.left < 0 || r.right > window.innerWidth) {
    ensureVisible(preferred, false);
  }
  return true;
}

/**
 * Focus a page's primary element after navigation, but only if focus was lost
 * (e.g. the previously focused element unmounted).
 */
export function restoreFocusToPage(): void {
  const ae = document.activeElement as HTMLElement | null;
  if (ae && ae !== document.body && ae.isConnected && ae.matches(FOCUSABLE) && isVisible(ae)) return;
  const scope = getActiveScope();
  const cands = getCandidates(scope);
  // Prefer an [data-autofocus] element that lives inside the main page area.
  const preferred = cands.find((el) => el.hasAttribute('data-autofocus')) ?? cands.find((el) => !el.closest('.sidebar'));
  if (preferred) focusElement(preferred, { scroll: false });
}

function moveFocus(dir: SpatialDir): boolean {
  if (document.querySelector('.player')) return false;
  const scope = getActiveScope();
  const curEl = document.activeElement as HTMLElement | null;
  if (!curEl || curEl === document.body || !scope.contains(curEl) || !curEl.matches(FOCUSABLE)) {
    return focusInScope(scope);
  }
  const cur = curEl.getBoundingClientRect();
  const cx = cur.left + cur.width / 2;
  const cy = cur.top + cur.height / 2;
  const cands = getCandidates(scope);
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of cands) {
    if (el === curEl) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const tx = r.left + r.width / 2;
    const ty = r.top + r.height / 2;
    const dx = tx - cx;
    const dy = ty - cy;
    let primary = 0;
    let secondary = 0;
    let overlap = 0;
    let minSize = 1;
    if (dir === 'right') {
      if (dx <= 2) continue;
      primary = dx;
      secondary = Math.abs(dy);
      overlap = Math.min(cur.bottom, r.bottom) - Math.max(cur.top, r.top);
      minSize = Math.min(cur.height, r.height);
    } else if (dir === 'left') {
      if (dx >= -2) continue;
      primary = -dx;
      secondary = Math.abs(dy);
      overlap = Math.min(cur.bottom, r.bottom) - Math.max(cur.top, r.top);
      minSize = Math.min(cur.height, r.height);
    } else if (dir === 'down') {
      if (dy <= 2) continue;
      primary = dy;
      secondary = Math.abs(dx);
      overlap = Math.min(cur.right, r.right) - Math.max(cur.left, r.left);
      minSize = Math.min(cur.width, r.width);
    } else {
      if (dy >= -2) continue;
      primary = -dy;
      secondary = Math.abs(dx);
      overlap = Math.min(cur.right, r.right) - Math.max(cur.left, r.left);
      minSize = Math.min(cur.width, r.width);
    }
    const aligned = overlap > minSize * 0.25;
    const score = primary + secondary * (aligned ? 0.45 : 3.2);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  if (best) {
    focusElement(best, { smooth: true });
    return true;
  }
  return false;
}

function keyToDir(key: string): SpatialDir | null {
  switch (key) {
    case 'ArrowLeft':
      return 'left';
    case 'ArrowRight':
      return 'right';
    case 'ArrowUp':
      return 'up';
    case 'ArrowDown':
      return 'down';
    default:
      return null;
  }
}

export function installSpatialNavigation(): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const dir = keyToDir(e.key);
    if (!dir) return;
    const target = e.target as HTMLElement | null;
    if (target) {
      if (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'range') return;
      const editable =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;
      if (editable) {
        const escape = target.getAttribute('data-spatial-escape');
        if (escape !== dir) return;
      }
    }
    if (moveFocus(dir)) e.preventDefault();
  };
  window.addEventListener('keydown', onKeyDown);
  return () => window.removeEventListener('keydown', onKeyDown);
}
