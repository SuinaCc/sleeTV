import { useEffect, useMemo, useRef, useState } from 'react';
import { Home as HomeIcon, RefreshCw, TriangleAlert } from 'lucide-react';
import { Player } from './components/Player';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ConfirmHost, Modal, Spinner, StateView, ToastHost } from './components/ui';
import { call, isTauri, listenEvent } from './lib/ipc';
import { installSpatialNavigation, restoreFocusToPage } from './lib/spatial';
import { Browse } from './pages/Browse';
import { Collection } from './pages/Collection';
import { DetailPage } from './pages/Detail';
import { Home } from './pages/Home';
import { FavoritesPage, HistoryPage } from './pages/Library';
import { Live } from './pages/Live';
import { Onboarding } from './pages/Onboarding';
import { Pan } from './pages/Pan';
import { Search } from './pages/Search';
import { Settings } from './pages/Settings';
import { Sources } from './pages/Sources';
import { parseRoute, serializeRoute, useStore } from './store';
import type { Route } from './types';

function routeLabel(r: Route | null): string {
  switch (r?.name) {
    case 'browse':
      return '站点分类';
    case 'collection':
      return r.kind === 'movie' ? '电影' : r.kind === 'series' ? '剧集' : r.kind === 'variety' ? '综艺' : '动漫';
    case 'detail':
      return '作品详情';
    case 'search':
      return '搜索';
    case 'live':
      return '直播';
    case 'favorites':
      return '片单';
    case 'history':
      return '观看历史';
    case 'pan':
      return '网盘';
    case 'sources':
      return '配置源';
    case 'settings':
      return '设置';
    case 'home':
    default:
      return '现在观看';
  }
}

function playerKeyOf(player: ReturnType<typeof useStore>['player']): string {
  if (!player) return '';
  if (player.kind === 'live') return `live:${player.channel.id}:${player.channel.live_source_id}`;
  return `vod:${player.item.site_id}:${player.item.key}:${player.lineIndex}:${player.episodeIndex}:${Math.floor(player.startPosition)}`;
}

function renderRoute(route: Route) {
  switch (route.name) {
    case 'home':
      return <Home />;
    case 'browse':
      return <Browse siteId={route.siteId} categoryId={route.categoryId} categoryName={route.categoryName} />;
    case 'collection':
      return <Collection kind={route.kind} />;
    case 'search':
      return <Search initialKeyword={route.keyword} initialSiteKey={route.siteKey} />;
    case 'detail':
      return <DetailPage siteId={route.siteId} itemKey={route.itemKey} seedItem={route.item} autoPlay={route.autoPlay} />;
    case 'live':
      return <Live channelId={route.channelId} />;
    case 'favorites':
      return <FavoritesPage tab={route.tab} />;
    case 'history':
      return <HistoryPage />;
    case 'pan':
      return <Pan />;
    case 'sources':
      return <Sources />;
    case 'settings':
      return <Settings />;
    default:
      return <Home />;
  }
}

function BootLoading() {
  return (
    <div className="app">
      <div className="app-ambient" />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div className="state-view compact">
          <Spinner />
          <div className="state-desc">正在启动 SleeTV…</div>
        </div>
      </div>
    </div>
  );
}

function BootError({ message }: { message: string }) {
  return (
    <div className="app">
      <div className="app-ambient" />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
        }}
      >
        <StateView
          kind="error"
          title="SleeTV 启动失败"
          description={message || '初始化本地数据时发生未知错误，请重试或查看日志。'}
          actions={
            <button
              type="button"
              className="btn btn-primary"
              data-focusable
              data-autofocus
              onClick={() => window.location.reload()}
            >
              <RefreshCw size={16} />
              重新加载
            </button>
          }
        />
      </div>
    </div>
  );
}

export default function App() {
  const {
    ready,
    bootError,
    compliance,
    showOnboarding,
    session,
    route,
    navKey,
    canGoBack,
    navigate,
    replace,
    back,
    player,
    flushPlayer,
    settings,
  } = useStore();

  const scrollRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const [recoveryDismissed, setRecoveryDismissed] = useState(false);
  const scrollMemoryRef = useRef<Map<string, number>>(new Map());
  const lastScrollRef = useRef(0);
  const prevRouteKeyRef = useRef('');
  const userScrolledRef = useRef(false);

  const handlePageScroll = () => {
    const el = scrollRef.current;
    if (el) lastScrollRef.current = el.scrollTop;
  };
  const markUserScroll = () => {
    userScrolledRef.current = true;
  };

  // tvOS-style spatial keyboard navigation (arrow keys move focus geometrically).
  useEffect(() => installSpatialNavigation(), []);

  // Graceful close: flush player progress / sessions before the window closes.
  useEffect(() => {
    let disposed = false;
    let un: (() => void) | null = null;
    (async () => {
      const off = await listenEvent<unknown>('window:close-request', () => {
        if (disposed || closingRef.current) return;
        closingRef.current = true;
        void (async () => {
          try {
            await flushPlayer();
            if (isTauri) {
              await call('window_close_now');
              return;
            }
          } catch {
            /* fall through and allow the backend watchdog to close */
          }
          window.setTimeout(() => {
            closingRef.current = false;
          }, 800);
        })();
      });
      if (disposed) off();
      else un = off;
    })();
    return () => {
      disposed = true;
      un?.();
    };
  }, [flushPlayer]);

  // Remember each page's scroll position and restore it when the user returns
  // (e.g. back from a detail page or re-entering a browse section).
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const key = serializeRoute(route);
    const prevKey = prevRouteKeyRef.current;
    if (prevKey && prevKey !== key) scrollMemoryRef.current.set(prevKey, lastScrollRef.current);
    prevRouteKeyRef.current = key;
    const saved = scrollMemoryRef.current.get(key) ?? 0;
    userScrolledRef.current = false;
    el.scrollTop = saved;
    let retry = 0;
    if (saved > 0) {
      // Content may still be loading (skeleton grids are shorter than the
      // final layout), so retry once shortly after unless the user scrolled.
      retry = window.setTimeout(() => {
        if (userScrolledRef.current) return;
        if (el.scrollTop >= saved - 2) return;
        el.scrollTop = saved;
      }, 320);
    }
    return () => {
      if (retry) window.clearTimeout(retry);
    };
  }, [navKey]);

  // Restore a sensible focus target after navigation / after the player closes.
  useEffect(() => {
    if (!ready || showOnboarding || player) return;
    const t = window.setTimeout(() => {
      if (document.querySelector('.player') || document.querySelector('.modal-root')) return;
      restoreFocusToPage();
    }, 70);
    return () => window.clearTimeout(t);
  }, [ready, showOnboarding, navKey, route, player]);

  // Global shortcuts: Ctrl+F / Ctrl+K / "/" search, Alt+Left / Escape back.
  useEffect(() => {
    if (!ready || !compliance?.confirmed) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const editable =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      const overlayOpen = () =>
        Boolean(document.querySelector('.player') || document.querySelector('.modal-root') || document.querySelector('.popover'));

      if (e.key === 'Escape') {
        if (editable || overlayOpen()) return;
        if (canGoBack) {
          e.preventDefault();
          back();
        }
        return;
      }

      if (e.altKey && e.key === 'ArrowLeft') {
        if (document.querySelector('.player') || document.querySelector('.modal-root')) return;
        if (canGoBack) {
          e.preventDefault();
          back();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'f' || e.key === 'F' || e.key === 'k' || e.key === 'K')) {
        if (document.querySelector('.player')) return;
        e.preventDefault();
        navigate({ name: 'search' });
        return;
      }

      if (e.key === '/' && !editable && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (document.querySelector('.player') || document.querySelector('.modal-root')) return;
        e.preventDefault();
        navigate({ name: 'search' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ready, compliance?.confirmed, canGoBack, back, navigate]);

  const recoveryRoute = useMemo<Route | null>(() => {
    if (!session?.recovered_from_crash) return null;
    return parseRoute(session.last_page || '');
  }, [session]);

  if (!ready) return <BootLoading />;
  if (bootError) return <BootError message={bootError} />;

  if (showOnboarding) {
    return (
      <>
        <Onboarding />
        <ToastHost />
      </>
    );
  }

  const showRecovery =
    Boolean(session?.recovered_from_crash) && !recoveryDismissed && Boolean(compliance?.confirmed);
  const canResumePage = Boolean(recoveryRoute && recoveryRoute.name !== 'home');

  const dismissRecovery = () => setRecoveryDismissed(true);

  const resumeLastPage = () => {
    if (recoveryRoute && recoveryRoute.name !== 'home') {
      replace(recoveryRoute);
    }
    dismissRecovery();
  };

  return (
    <div className={`app${settings.sidebar_collapsed ? ' is-sidebar-collapsed' : ''}`}>
      <div className="app-ambient" />
      <Sidebar />
      <main className="app-main">
        <TopBar />
        <div
          className="page-scroll"
          ref={scrollRef}
          onScroll={handlePageScroll}
          onWheel={markUserScroll}
          onTouchMove={markUserScroll}
          onKeyDown={markUserScroll}
        >
          <div key={navKey}>{renderRoute(route)}</div>
        </div>
      </main>

      {player && <Player key={playerKeyOf(player)} request={player} />}

      <ConfirmHost />
      <ToastHost />

      {showRecovery && (
        <Modal
          size="narrow"
          title="检测到上次异常退出"
          icon={
            <div
              className="state-icon warn"
              style={{ width: 34, height: 34, borderRadius: 10, marginBottom: 0 }}
            >
              <TriangleAlert size={17} />
            </div>
          }
          onClose={dismissRecovery}
          footer={
            <>
              <button
                type="button"
                className="btn btn-soft"
                data-focusable
                data-autofocus={canResumePage ? 'true' : undefined}
                onClick={dismissRecovery}
              >
                <HomeIcon size={16} />
                留在首页
              </button>
              {canResumePage && (
                <button type="button" className="btn btn-primary" data-focusable onClick={resumeLastPage}>
                  回到「{routeLabel(recoveryRoute)}」
                </button>
              )}
            </>
          }
        >
          <p className="confirm-text">
            {canResumePage
              ? `SleeTV 上次似乎没有正常退出。要回到上次停留的「${routeLabel(recoveryRoute)}」页面吗？你的收藏与观看进度已保存在本机。`
              : 'SleeTV 上次似乎没有正常退出。你的收藏、观看历史与设置已保存在本机，可以继续正常使用。'}
          </p>
        </Modal>
      )}
    </div>
  );
}
