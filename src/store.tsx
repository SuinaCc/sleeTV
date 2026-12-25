import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { call, errorMessage, listenEvent } from './lib/ipc';
import { resetPrefetchState } from './lib/detailPrefetch';
import type {
  AppSettings,
  ComplianceStatus,
  ConfigChangedEvent,
  ConfigSourceView,
  ConfirmOptions,
  PlayerRequest,
  Route,
  SessionInfo,
  SiteView,
  ToastItem,
} from './types';

const SETTING_KEYS: (keyof AppSettings)[] = [
  'theme',
  'reduce_motion',
  'autoplay',
  'resume_prompt',
  'perf_mode',
  'allow_lan_metadata',
  'default_ua',
  'view_mode',
  'sidebar_collapsed',
  'active_source_id',
  'active_site_id',
  'last_page',
];

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'deep',
  reduce_motion: false,
  autoplay: true,
  resume_prompt: true,
  perf_mode: false,
  allow_lan_metadata: false,
  default_ua: '',
  view_mode: 'poster',
  sidebar_collapsed: false,
  active_source_id: 0,
  active_site_id: 0,
  last_page: '',
};

export function serializeRoute(r: Route): string {
  switch (r.name) {
    case 'home':
      return 'home';
    case 'browse':
      return `browse:${r.siteId}:${r.categoryId ?? ''}`;
    case 'collection':
      return `collection:${r.kind}`;
    case 'detail':
      return `detail:${r.siteId}:${r.itemKey}`;
    case 'search':
      return 'search';
    case 'live':
      return 'live';
    case 'favorites':
      return `favorites:${r.tab ?? 'vod'}`;
    case 'history':
      return 'history';
    case 'pan':
      return 'pan';
    case 'sources':
      return 'sources';
    case 'settings':
      return 'settings';
    default:
      return 'home';
  }
}

export function parseRoute(s: string): Route | null {
  if (!s) return null;
  const parts = s.split(':');
  switch (parts[0]) {
    case 'home':
      return { name: 'home' };
    case 'browse': {
      const siteId = Number(parts[1]);
      if (!Number.isFinite(siteId) || siteId <= 0) return null;
      const rest = parts.slice(2).join(':');
      return { name: 'browse', siteId, categoryId: rest || undefined };
    }
    case 'detail': {
      const siteId = Number(parts[1]);
      const itemKey = parts.slice(2).join(':');
      if (!Number.isFinite(siteId) || siteId <= 0 || !itemKey) return null;
      return { name: 'detail', siteId, itemKey };
    }
    case 'collection': {
      const kind = parts[1];
      if (kind !== 'movie' && kind !== 'series' && kind !== 'anime' && kind !== 'variety') return null;
      return { name: 'collection', kind };
    }
    case 'search':
      return { name: 'search' };
    case 'live':
      return { name: 'live' };
    case 'favorites':
      return { name: 'favorites', tab: parts[1] === 'live' ? 'live' : 'vod' };
    case 'history':
      return { name: 'history' };
    case 'pan':
      return { name: 'pan' };
    case 'sources':
      return { name: 'sources' };
    case 'settings':
      return { name: 'settings' };
    default:
      return null;
  }
}

function applyAppearance(s: AppSettings): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = s.theme === 'system' ? (dark ? 'deep' : 'light') : s.theme;
  html.dataset.theme = resolved;
  html.dataset.reduceMotion = s.reduce_motion ? 'true' : 'false';
  html.dataset.perf = s.perf_mode ? 'true' : 'false';
  html.style.colorScheme = resolved === 'deep' ? 'dark' : 'light';
  try {
    localStorage.setItem(
      'sleetv:appearance',
      JSON.stringify({ theme: s.theme, reduceMotion: s.reduce_motion, perf: s.perf_mode }),
    );
  } catch {
    /* storage unavailable */
  }
}

interface NavState {
  route: Route;
  canGoBack: boolean;
  key: number;
}

export interface AppStore {
  ready: boolean;
  bootError: string | null;
  compliance: ComplianceStatus | null;
  session: SessionInfo | null;
  showOnboarding: boolean;
  finishOnboarding: () => Promise<void>;

  settings: AppSettings;
  setSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => Promise<void>;

  sources: ConfigSourceView[];
  sites: SiteView[];
  enabledSites: SiteView[];
  activeSource: ConfigSourceView | undefined;
  activeSite: SiteView | undefined;
  refreshMeta: () => Promise<void>;
  setActiveSource: (id: number) => Promise<void>;
  setActiveSite: (id: number) => Promise<void>;

  catalogVersion: number;
  bumpCatalog: () => void;
  libraryVersion: number;
  bumpLibrary: () => void;

  route: Route;
  navKey: number;
  canGoBack: boolean;
  navigate: (r: Route) => void;
  replace: (r: Route) => void;
  back: () => void;

  track: (eventName: string, params?: Record<string, unknown>) => void;

  toasts: ToastItem[];
  toast: (message: string, kind?: ToastItem['kind']) => void;
  dismissToast: (id: number) => void;

  confirmOpts: ConfirmOptions | null;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  resolveConfirm: (ok: boolean) => void;

  player: PlayerRequest | null;
  openPlayer: (req: PlayerRequest) => void;
  closePlayer: () => void;
  registerPlayerFlush: (fn: (() => Promise<void>) | null) => void;
  flushPlayer: () => Promise<void>;
}

const StoreContext = createContext<AppStore | null>(null);

export function useStore(): AppStore {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [compliance, setCompliance] = useState<ComplianceStatus | null>(null);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [onboardingDone, setOnboardingDone] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const settingsRef = useRef<AppSettings>(DEFAULT_SETTINGS);

  const [sources, setSources] = useState<ConfigSourceView[]>([]);
  const [sites, setSites] = useState<SiteView[]>([]);

  const [catalogVersion, setCatalogVersion] = useState(0);
  const [libraryVersion, setLibraryVersion] = useState(0);

  const [nav, setNav] = useState<NavState>({ route: { name: 'home' }, canGoBack: false, key: 0 });
  const historyRef = useRef<{ stack: Route[]; index: number }>({ stack: [{ name: 'home' }], index: 0 });

  // ----- toasts -----
  const toastSeq = useRef(1);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);
  const toast = useCallback(
    (message: string, kind: ToastItem['kind'] = 'info') => {
      const id = toastSeq.current++;
      setToasts((t) => [...t.slice(-3), { id, kind, message }]);
      window.setTimeout(() => dismissToast(id), kind === 'error' ? 6500 : 4200);
    },
    [dismissToast],
  );

  // ----- confirm dialog -----
  const confirmRef = useRef<{ opts: ConfirmOptions; resolve: (v: boolean) => void } | null>(null);
  const [confirmOpts, setConfirmOpts] = useState<ConfirmOptions | null>(null);
  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      confirmRef.current = { opts, resolve };
      setConfirmOpts(opts);
    });
  }, []);
  const resolveConfirm = useCallback((ok: boolean) => {
    const cur = confirmRef.current;
    confirmRef.current = null;
    setConfirmOpts(null);
    cur?.resolve(ok);
  }, []);

  // ----- settings -----
  const updateSettingsState = useCallback((next: AppSettings) => {
    settingsRef.current = next;
    setSettings(next);
  }, []);

  const patchSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      const next = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setSettings(next);
    },
    [],
  );

  const setSetting = useCallback(
    async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      const prev = settingsRef.current[key];
      if (prev === value) return;
      patchSettings({ [key]: value } as Partial<AppSettings>);
      try {
        await call('settings_set', { key, valueJson: value });
      } catch (e) {
        patchSettings({ [key]: prev } as Partial<AppSettings>);
        toast(errorMessage(e), 'error');
      }
    },
    [patchSettings, toast],
  );

  // Apply theme + motion/perf flags to <html>.
  useEffect(() => {
    applyAppearance(settings);
    if (settings.theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyAppearance(settingsRef.current);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [settings]);

  const loadSettings = useCallback(async (): Promise<AppSettings> => {
    const results = await Promise.all(
      SETTING_KEYS.map(async (k) => {
        try {
          const r = await call<{ value_json: unknown }>('settings_get', { key: k });
          return [k, r?.value_json] as const;
        } catch {
          return [k, undefined] as const;
        }
      }),
    );
    const next: AppSettings = { ...DEFAULT_SETTINGS };
    for (const [k, v] of results) {
      if (v === undefined || v === null) continue;
      switch (k) {
        case 'theme':
          if (v === 'deep' || v === 'light' || v === 'system') next.theme = v;
          break;
        case 'view_mode':
          if (v === 'poster' || v === 'list') next.view_mode = v;
          break;
        case 'default_ua':
        case 'last_page':
          if (typeof v === 'string') next[k] = v;
          break;
        case 'active_source_id':
        case 'active_site_id':
          if (typeof v === 'number' && Number.isFinite(v)) next[k] = Math.max(0, Math.floor(v));
          else if (typeof v === 'string' && /^\d+$/.test(v)) next[k] = Number(v);
          break;
        default:
          if (typeof v === 'boolean') (next as unknown as Record<string, unknown>)[k] = v;
      }
    }
    updateSettingsState(next);
    return next;
  }, [updateSettingsState]);

  const loadMeta = useCallback(async (): Promise<void> => {
    try {
      const srcs = await call<ConfigSourceView[]>('config_source_list');
      let activeSourceId = settingsRef.current.active_source_id;
      const sourceValid = srcs.some((s) => s.id === activeSourceId && s.enabled);
      if (!sourceValid) {
        const first = srcs
          .filter((s) => s.enabled)
          .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)[0];
        activeSourceId = first ? first.id : 0;
      }
      let siteList: SiteView[] = [];
      if (activeSourceId > 0) {
        siteList = await call<SiteView[]>('site_list', {
          configSourceId: activeSourceId,
          includeDisabled: true,
        });
      }
      let activeSiteId = settingsRef.current.active_site_id;
      const siteValid = siteList.some((s) => s.id === activeSiteId && s.enabled);
      if (!siteValid) {
        // Prefer sites that are actually usable; spider/plugin-only sites stay
        // selectable but must not become the default landing site.
        const firstSite = siteList
          .filter((s) => s.enabled)
          .sort(
            (a, b) =>
              Number(b.available) - Number(a.available) ||
              a.sort_order - b.sort_order ||
              a.id - b.id,
          )[0];
        activeSiteId = firstSite ? firstSite.id : 0;
      }
      setSources(srcs);
      setSites(siteList);
      if (activeSourceId !== settingsRef.current.active_source_id) {
        patchSettings({ active_source_id: activeSourceId });
        call('settings_set', { key: 'active_source_id', valueJson: activeSourceId }).catch(() => {});
      }
      if (activeSiteId !== settingsRef.current.active_site_id) {
        patchSettings({ active_site_id: activeSiteId });
        call('settings_set', { key: 'active_site_id', valueJson: activeSiteId }).catch(() => {});
      }
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }, [patchSettings, toast]);

  const hydrateConfirmed = useCallback(async () => {
    await loadSettings();
    await loadMeta();
  }, [loadSettings, loadMeta]);

  // Initial bootstrap.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const st = await call<ComplianceStatus>('compliance_status');
        if (cancelled) return;
        setCompliance(st);
        try {
          const sess = await call<SessionInfo>('session_start');
          if (!cancelled) setSession(sess);
        } catch {
          /* session marker failure is non-fatal */
        }
        if (st.confirmed) {
          await hydrateConfirmed();
        }
        if (!cancelled) setReady(true);
      } catch (e) {
        if (!cancelled) {
          setBootError(errorMessage(e));
          setReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateConfirmed]);

  const finishOnboarding = useCallback(async () => {
    try {
      const st = await call<ComplianceStatus>('compliance_status');
      setCompliance(st);
    } catch {
      /* keep prior status */
    }
    await hydrateConfirmed();
    setOnboardingDone(true);
  }, [hydrateConfirmed]);

  const showOnboarding = ready && compliance !== null && !compliance.confirmed && !onboardingDone;

  // Active source / site derived state.
  const activeSource = useMemo(
    () => sources.find((s) => s.id === settings.active_source_id) ?? sources.find((s) => s.enabled) ?? sources[0],
    [sources, settings.active_source_id],
  );
  const enabledSites = useMemo(
    () => sites.filter((s) => s.enabled).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
    [sites],
  );
  const activeSite = useMemo(
    () =>
      sites.find((s) => s.id === settings.active_site_id && s.enabled) ??
      enabledSites[0] ??
      sites.find((s) => s.enabled),
    [sites, settings.active_site_id, enabledSites],
  );

  const refreshMeta = useCallback(async () => {
    await loadMeta();
  }, [loadMeta]);

  const setActiveSource = useCallback(
    async (id: number) => {
      await setSetting('active_source_id', id);
      setCatalogVersion((v) => v + 1);
      await loadMeta();
    },
    [setSetting, loadMeta],
  );

  const setActiveSite = useCallback(
    async (id: number) => {
      await setSetting('active_site_id', id);
    },
    [setSetting],
  );

  const bumpCatalog = useCallback(() => setCatalogVersion((v) => v + 1), []);
  const bumpLibrary = useCallback(() => setLibraryVersion((v) => v + 1), []);

  // ----- routing -----
  const navigate = useCallback((r: Route) => {
    const h = historyRef.current;
    const top = h.stack[h.index];
    if (top && serializeRoute(top) === serializeRoute(r)) return;
    let stack = h.stack.slice(0, h.index + 1);
    stack.push(r);
    if (stack.length > 40) stack = stack.slice(stack.length - 40);
    h.stack = stack;
    h.index = stack.length - 1;
    setNav((n) => ({ route: r, canGoBack: h.index > 0, key: n.key + 1 }));
  }, []);

  const replace = useCallback((r: Route) => {
    const h = historyRef.current;
    h.stack[h.index] = r;
    setNav((n) => ({ route: r, canGoBack: h.index > 0, key: n.key + 1 }));
  }, []);

  const back = useCallback(() => {
    const h = historyRef.current;
    if (h.index <= 0) return;
    h.index -= 1;
    setNav((n) => ({ route: h.stack[h.index], canGoBack: h.index > 0, key: n.key + 1 }));
  }, []);

  const track = useCallback((eventName: string, params?: Record<string, unknown>) => {
    call('telemetry_track', { eventName, params: params ?? {} }).catch(() => {});
  }, []);

  // Persist last page + page_view telemetry.
  useEffect(() => {
    if (!ready || !compliance?.confirmed) return;
    const ser = serializeRoute(nav.route);
    if (settingsRef.current.last_page !== ser) {
      settingsRef.current = { ...settingsRef.current, last_page: ser };
      call('settings_set', { key: 'last_page', valueJson: ser }).catch(() => {});
    }
    call('telemetry_track', { eventName: 'page_view', params: { page: nav.route.name } }).catch(() => {});
  }, [nav, ready, compliance?.confirmed]);

  // Backend events.
  useEffect(() => {
    if (!ready || !compliance?.confirmed) return;
    let disposed = false;
    const uns: Array<() => void> = [];
    (async () => {
      const u1 = await listenEvent<ConfigChangedEvent>('config:changed', () => {
        if (disposed) return;
        resetPrefetchState();
        loadMeta();
        setCatalogVersion((v) => v + 1);
      });
      const u2 = await listenEvent<{ message?: string; kind?: string } | string>('system:toast', (p) => {
        if (disposed) return;
        const msg = typeof p === 'string' ? p : p?.message ?? '';
        if (!msg) return;
        const kind = typeof p === 'string' ? 'info' : p.kind === 'error' || p.kind === 'success' ? p.kind : 'info';
        toast(msg, kind);
      });
      uns.push(u1, u2);
      if (disposed) uns.forEach((u) => u());
    })();
    return () => {
      disposed = true;
      uns.forEach((u) => u());
    };
  }, [ready, compliance?.confirmed, loadMeta, toast]);

  // ----- player -----
  const [player, setPlayer] = useState<PlayerRequest | null>(null);
  const flushRef = useRef<(() => Promise<void>) | null>(null);
  const registerPlayerFlush = useCallback((fn: (() => Promise<void>) | null) => {
    flushRef.current = fn;
  }, []);
  const flushPlayer = useCallback(async () => {
    try {
      await flushRef.current?.();
    } catch {
      /* best effort */
    }
  }, []);
  const openPlayer = useCallback((req: PlayerRequest) => {
    setPlayer(req);
  }, []);
  const closePlayer = useCallback(() => {
    flushRef.current = null;
    setPlayer(null);
    setLibraryVersion((v) => v + 1);
  }, []);

  const value: AppStore = useMemo(
    () => ({
      ready,
      bootError,
      compliance,
      session,
      showOnboarding,
      finishOnboarding,
      settings,
      setSetting,
      sources,
      sites,
      enabledSites,
      activeSource,
      activeSite,
      refreshMeta,
      setActiveSource,
      setActiveSite,
      catalogVersion,
      bumpCatalog,
      libraryVersion,
      bumpLibrary,
      route: nav.route,
      navKey: nav.key,
      canGoBack: nav.canGoBack,
      navigate,
      replace,
      back,
      track,
      toasts,
      toast,
      dismissToast,
      confirmOpts,
      confirm,
      resolveConfirm,
      player,
      openPlayer,
      closePlayer,
      registerPlayerFlush,
      flushPlayer,
    }),
    [
      ready,
      bootError,
      compliance,
      session,
      showOnboarding,
      finishOnboarding,
      settings,
      setSetting,
      sources,
      sites,
      enabledSites,
      activeSource,
      activeSite,
      refreshMeta,
      setActiveSource,
      setActiveSite,
      catalogVersion,
      bumpCatalog,
      libraryVersion,
      bumpLibrary,
      nav,
      navigate,
      replace,
      back,
      track,
      toasts,
      toast,
      dismissToast,
      confirmOpts,
      confirm,
      resolveConfirm,
      player,
      openPlayer,
      closePlayer,
      registerPlayerFlush,
      flushPlayer,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
