import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderOpen,
  List,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { SelectMenu } from '../components/SelectMenu';
import { LoadingBlock, Modal, Segmented, StateView } from '../components/ui';
import { call, errorMessage, isTauri } from '../lib/ipc';
import { posterInitial, tintClass } from '../lib/format';
import { usePoster } from '../lib/poster';
import { useStore } from '../store';
import type {
  Favorite,
  LiveChannel,
  LiveGroup,
  LiveImportResult,
  LiveSourceView,
  Page,
} from '../types';
import { favoriteToLiveChannel } from './Library';

const LIVE_SOURCE_KEY = 'sleetv:live-source';

function readStoredSourceId(): number {
  try {
    const n = Number(localStorage.getItem(LIVE_SOURCE_KEY));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function storeSourceId(id: number): void {
  try {
    localStorage.setItem(LIVE_SOURCE_KEY, String(id));
  } catch {
    /* ignore */
  }
}

function ChannelLogo({ channel }: { channel: LiveChannel }) {
  const { src } = usePoster(channel.logo || '');
  const initial = posterInitial(channel.name || '?');
  return (
    <span className={`channel-logo ${tintClass(channel.name || '?')}`} aria-hidden="true">
      {initial}
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      ) : null}
    </span>
  );
}

interface FavRow {
  fav: Favorite;
  channel: LiveChannel;
}

function parseFavoriteChannelId(f: Favorite): number {
  try {
    const extra = JSON.parse(f.extra_json || '{}') as { channel_id?: number };
    const id = Number(extra.channel_id);
    if (Number.isFinite(id) && id > 0) return id;
  } catch {
    /* ignore */
  }
  if (f.item_key.startsWith('live:')) {
    const id = Number(f.item_key.slice(5));
    if (Number.isFinite(id) && id > 0) return id;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Live source import modal
// ---------------------------------------------------------------------------

function LiveImportModal({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: (res: LiveImportResult) => void;
}) {
  const { toast } = useStore();
  const [tab, setTab] = useState<'url' | 'local' | 'text'>('url');
  const [url, setUrl] = useState('');
  const [filePath, setFilePath] = useState('');
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const pickFile = async () => {
    try {
      if (!isTauri) {
        setFilePath('D:\\预览\\live.m3u');
        return;
      }
      const { open } = await import('@tauri-apps/plugin-dialog');
      const file = await open({
        multiple: false,
        filters: [{ name: '直播源文件', extensions: ['m3u', 'm3u8', 'txt'] }],
      });
      if (typeof file === 'string') setFilePath(file);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const canSubmit =
    tab === 'url' ? /^https?:\/\//i.test(url.trim()) : tab === 'local' ? Boolean(filePath.trim()) : Boolean(text.trim());

  const submit = async () => {
    if (!canSubmit || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await call<LiveImportResult>('live_source_import', {
        sourceType: tab === 'url' ? 'url' : 'local',
        location: tab === 'url' ? url.trim() : tab === 'local' ? filePath.trim() : '',
        content: tab === 'text' ? text : undefined,
        name: name.trim() || undefined,
      });
      if (!mountedRef.current) return;
      toast(
        `已导入 ${res.channel_count} 个频道，共 ${res.group_count} 个分组${res.skipped ? `（跳过 ${res.skipped} 条无效行）` : ''}`,
        'success',
      );
      onImported(res);
    } catch (e) {
      if (mountedRef.current) setError(errorMessage(e));
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  return (
    <Modal
      title="导入直播源"
      closable={!busy}
      onClose={() => {
        if (!busy) onClose();
      }}
      icon={
        <div className="state-icon accent" style={{ width: 36, height: 36, borderRadius: 11, marginBottom: 0 }}>
          <Radio size={18} />
        </div>
      }
      footer={
        <>
          <button type="button" className="btn btn-soft" data-focusable disabled={busy} onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-focusable
            data-autofocus={tab !== 'url' ? 'true' : undefined}
            disabled={!canSubmit || busy}
            onClick={() => void submit()}
          >
            {busy ? (
              <>
                <span className="spinner sm" />
                正在解析…
              </>
            ) : (
              <>
                <Plus size={16} />
                导入直播源
              </>
            )}
          </button>
        </>
      }
    >
      <div className="import-body">
        <Segmented
          ariaLabel="导入方式"
          value={tab}
          onChange={(v) => {
            setTab(v);
            setError(null);
          }}
          options={[
            { value: 'url', label: '订阅地址' },
            { value: 'local', label: '本地文件' },
            { value: 'text', label: '粘贴文本' },
          ]}
        />

        {tab === 'url' && (
          <div className="field">
            <label className="field-label">订阅地址</label>
            <input
              className="input"
              data-focusable
              data-autofocus
              value={url}
              spellCheck={false}
              autoComplete="off"
              placeholder="https://example.com/live.m3u"
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void submit();
                }
              }}
            />
            <div className="field-hint">仅支持 http / https 地址，应用会按你的网络授权规则访问该地址。</div>
          </div>
        )}

        {tab === 'local' && (
          <div className="field">
            <label className="field-label">本地文件</label>
            <div className="row" style={{ gap: 8 }}>
              <input
                className="input"
                data-focusable
                readOnly
                value={filePath}
                placeholder="选择 .m3u / .m3u8 / .txt 直播源文件"
                style={{ flex: 1, minWidth: 0 }}
              />
              <button type="button" className="btn btn-soft" data-focusable onClick={() => void pickFile()}>
                <FolderOpen size={15} />
                选择文件
              </button>
            </div>
            <div className="field-hint">文件内容仅在本机解析，不会上传到任何服务器。</div>
          </div>
        )}

        {tab === 'text' && (
          <div className="field">
            <label className="field-label">直播源内容</label>
            <textarea
              className="textarea"
              data-focusable
              data-autofocus
              rows={7}
              value={text}
              spellCheck={false}
              placeholder={'#EXTM3U\n#EXTINF:-1 tvg-id="cctv1" group-title="央视",CCTV-1\nhttps://.../cctv1.m3u8\n\n或：\n央视,#genre#\nCCTV-1,https://.../cctv1.m3u8'}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="field-hint">支持 M3U / M3U8 扩展格式，以及「分组,#genre#」文本格式。</div>
          </div>
        )}

        <div className="field">
          <label className="field-label">显示名称（可选）</label>
          <input
            className="input"
            data-focusable
            value={name}
            maxLength={80}
            placeholder="留空则根据地址或文件名自动命名"
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {error && <div className="error-box">{error}</div>}

        <div className="field-hint">
          重复导入同名且同地址的直播源会覆盖更新原有频道。直播源由你自己提供，SleeTV 不内置任何频道或订阅地址。
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Live page
// ---------------------------------------------------------------------------

export function Live({ channelId }: { channelId?: number }) {
  const { navigate, openPlayer, toast, confirm, bumpLibrary, libraryVersion } = useStore();

  const [sources, setSources] = useState<LiveSourceView[]>([]);
  const [sourcesLoading, setSourcesLoading] = useState(true);
  const [sourcesError, setSourcesError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [sourceId, setSourceId] = useState<number>(() => readStoredSourceId());
  const [groups, setGroups] = useState<LiveGroup[]>([]);
  const [activeGroup, setActiveGroup] = useState<number | null>(null);

  const [keyword, setKeyword] = useState('');
  const [debouncedKw, setDebouncedKw] = useState('');

  const [channels, setChannels] = useState<LiveChannel[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [chLoading, setChLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [chError, setChError] = useState<string | null>(null);

  const [favs, setFavs] = useState<Favorite[]>([]);
  const [favBusy, setFavBusy] = useState<number | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const chReqRef = useRef(0);
  const srcReqRef = useRef(0);
  const resumedRef = useRef(false);

  // ----- load live sources -----
  useEffect(() => {
    const req = ++srcReqRef.current;
    setSourcesLoading(true);
    setSourcesError(null);
    call<LiveSourceView[]>('live_source_list')
      .then((list) => {
        if (req !== srcReqRef.current) return;
        const arr = list ?? [];
        setSources(arr);
        setSourceId((prev) => {
          if (arr.some((s) => s.id === prev)) return prev;
          const pick = arr.find((s) => s.enabled) ?? arr[0];
          const next = pick ? pick.id : 0;
          storeSourceId(next);
          return next;
        });
      })
      .catch((e) => {
        if (req !== srcReqRef.current) return;
        setSourcesError(errorMessage(e));
        setSources([]);
      })
      .finally(() => {
        if (req === srcReqRef.current) setSourcesLoading(false);
      });
  }, [reloadKey]);

  // ----- load live favorites -----
  useEffect(() => {
    let cancelled = false;
    call<Page<Favorite>>('favorite_list', { targetType: 'live', page: 1, pageSize: 200 })
      .then((p) => {
        if (!cancelled) setFavs(p.items ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [reloadKey, libraryVersion]);

  // ----- debounce keyword -----
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedKw(keyword.trim()), 260);
    return () => window.clearTimeout(t);
  }, [keyword]);

  // ----- load groups when the source changes -----
  useEffect(() => {
    setGroups([]);
    setActiveGroup(null);
    if (!sourceId) return;
    let cancelled = false;
    call<LiveGroup[]>('live_group_list', { liveSourceId: sourceId })
      .then((g) => {
        if (!cancelled) setGroups(g ?? []);
      })
      .catch(() => {
        if (!cancelled) setGroups([]);
      });
    return () => {
      cancelled = true;
    };
  }, [sourceId, reloadKey]);

  // ----- load channels -----
  const fetchChannels = useCallback(
    async (pageNum: number, append: boolean) => {
      if (!sourceId) {
        setChannels([]);
        setTotal(0);
        setHasMore(false);
        return;
      }
      const req = ++chReqRef.current;
      if (append) setLoadingMore(true);
      else {
        setChLoading(true);
        setChError(null);
      }
      try {
        const kw = debouncedKw;
        const res = await call<Page<LiveChannel>>('live_channel_list', {
          liveSourceId: sourceId,
          groupId: !kw && activeGroup != null ? activeGroup : undefined,
          keyword: kw || undefined,
          page: pageNum,
          pageSize: 200,
        });
        if (req !== chReqRef.current) return;
        const items = res.items ?? [];
        setChannels((prev) => {
          if (!append) return items;
          const seen = new Set(prev.map((c) => c.id));
          return [...prev, ...items.filter((c) => !seen.has(c.id))];
        });
        setPage(res.page || pageNum);
        setHasMore(Boolean(res.has_more));
        setTotal(res.total ?? items.length);
      } catch (e) {
        if (req !== chReqRef.current) return;
        if (append) toast(errorMessage(e), 'error');
        else {
          setChError(errorMessage(e));
          setChannels([]);
          setTotal(0);
          setHasMore(false);
        }
      } finally {
        if (req === chReqRef.current) {
          setChLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [sourceId, activeGroup, debouncedKw, toast],
  );

  useEffect(() => {
    setChannels([]);
    setPage(1);
    void fetchChannels(1, false);
  }, [fetchChannels, reloadKey]);

  // Auto-resume a channel if the route carries one.
  useEffect(() => {
    if (resumedRef.current || !channelId || channels.length === 0) return;
    const ch = channels.find((c) => c.id === channelId);
    if (ch) {
      resumedRef.current = true;
      openPlayer({ kind: 'live', channel: ch });
    }
  }, [channelId, channels, openPlayer]);

  const source = useMemo(() => sources.find((s) => s.id === sourceId) ?? null, [sources, sourceId]);

  const favMap = useMemo(() => {
    const m = new Map<number, Favorite>();
    for (const f of favs) {
      const cid = parseFavoriteChannelId(f);
      if (cid > 0) m.set(cid, f);
    }
    return m;
  }, [favs]);

  const favRows = useMemo<FavRow[]>(() => {
    const rows: FavRow[] = [];
    for (const f of favs) {
      const ch = favoriteToLiveChannel(f);
      if (ch) rows.push({ fav: f, channel: ch });
      if (rows.length >= 8) break;
    }
    return rows;
  }, [favs]);

  const selectSource = (id: number) => {
    if (id === sourceId) return;
    setSourceId(id);
    storeSourceId(id);
    setActiveGroup(null);
    setKeyword('');
    setDebouncedKw('');
  };

  const onImported = (res: LiveImportResult) => {
    setImportOpen(false);
    setSourceId(res.live_source_id);
    storeSourceId(res.live_source_id);
    setActiveGroup(null);
    setKeyword('');
    setDebouncedKw('');
    setReloadKey((k) => k + 1);
    bumpLibrary();
  };

  const deleteSource = async () => {
    if (!source) return;
    const ok = await confirm({
      title: '删除直播源',
      message: `将删除「${source.name}」及其 ${source.channel_count} 个频道与相关直播收藏，此操作不可撤销。`,
      confirmText: '删除直播源',
      cancelText: '取消',
      danger: true,
    });
    if (!ok) return;
    try {
      await call('live_source_delete', { id: source.id });
      toast('直播源已删除', 'info');
      setSourceId(0);
      storeSourceId(0);
      setReloadKey((k) => k + 1);
      bumpLibrary();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const toggleFavorite = async (ch: LiveChannel) => {
    if (favBusy != null) return;
    setFavBusy(ch.id);
    try {
      const existing = favMap.get(ch.id);
      if (existing) {
        await call('live_channel_favorite_remove', { favoriteId: existing.id });
        toast('已取消收藏', 'info');
      } else {
        await call('live_channel_favorite_add', { channelId: ch.id });
        toast('已收藏频道', 'success');
      }
      bumpLibrary();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setFavBusy(null);
    }
  };

  const removeFavorite = async (f: Favorite) => {
    if (favBusy != null) return;
    setFavBusy(-f.id);
    try {
      await call('live_channel_favorite_remove', { favoriteId: f.id });
      toast('已取消收藏', 'info');
      bumpLibrary();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setFavBusy(null);
    }
  };

  const clearFilters = () => {
    setKeyword('');
    setDebouncedKw('');
    setActiveGroup(null);
  };

  const openChannel = (ch: LiveChannel) => {
    openPlayer({ kind: 'live', channel: ch });
  };

  const filtering = Boolean(debouncedKw) || activeGroup != null;
  const headSub = sourcesLoading
    ? '正在加载直播源…'
    : sources.length === 0
      ? '导入你拥有的直播源订阅，即可在这里观看直播频道'
      : source
        ? `${source.name} · ${source.group_count} 个分组 · ${source.channel_count} 个频道`
        : `${sources.length} 个直播源`;

  const favAutofocus = favRows.length === 0 && !filtering;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">直播</h1>
          <div className="page-sub">{headSub}</div>
        </div>
        <div className="page-head-actions">
          <button
            type="button"
            className="icon-btn"
            data-focusable
            title="刷新直播源"
            aria-label="刷新直播源"
            data-autofocus={sources.length === 0 && !sourcesLoading && !sourcesError ? 'true' : undefined}
            onClick={() => setReloadKey((k) => k + 1)}
          >
            <RefreshCw size={17} />
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-focusable
            data-autofocus={sources.length > 0 ? 'true' : undefined}
            onClick={() => setImportOpen(true)}
          >
            <Plus size={16} />
            导入直播源
          </button>
        </div>
      </div>

      {sourcesLoading && sources.length === 0 ? (
        <LoadingBlock label="正在加载直播源…" />
      ) : sourcesError ? (
        <StateView
          kind="network"
          title="无法加载直播源"
          description={sourcesError}
          actions={
            <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshCw size={16} />
              重试
            </button>
          }
        />
      ) : sources.length === 0 ? (
        <StateView
          kind="empty"
          title="还没有直播源"
          description="导入 M3U / TXT 格式的直播源订阅地址、本地文件或文本，频道列表会保存在本机。直播源由你自己提供，应用不内置任何频道。"
          actions={
            <>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                data-focusable
                data-autofocus
                onClick={() => setImportOpen(true)}
              >
                <Plus size={17} />
                导入直播源
              </button>
              <button type="button" className="btn btn-soft btn-lg" data-focusable onClick={() => navigate({ name: 'sources' })}>
                管理配置源
              </button>
            </>
          }
        />
      ) : (
        <div className="live-layout">
          <aside className="live-rail" aria-label="直播源与分组">
            <SelectMenu
              className="live-source-trigger"
              ariaLabel="选择直播源"
              title="直播源"
              value={sourceId ? String(sourceId) : ''}
              onChange={(v) => selectSource(Number(v))}
              menuWidth={210}
              options={sources.map((s) => ({
                value: String(s.id),
                label: s.name,
                hint: `${s.channel_count} 频道`,
              }))}
            />
            <div className="live-rail-actions">
              <button type="button" className="btn btn-soft btn-sm" data-focusable onClick={() => setImportOpen(true)}>
                <Plus size={14} />
                导入
              </button>
              <button
                type="button"
                className="icon-btn"
                data-focusable
                title="刷新当前直播源"
                aria-label="刷新当前直播源"
                onClick={() => setReloadKey((k) => k + 1)}
              >
                <RefreshCw size={15} />
              </button>
              <button
                type="button"
                className="icon-btn"
                data-focusable
                title="删除当前直播源"
                aria-label="删除当前直播源"
                disabled={!source}
                onClick={() => void deleteSource()}
              >
                <Trash2 size={15} />
              </button>
            </div>

            <div className="group-list" role="list" aria-label="频道分组">
              <button
                type="button"
                role="listitem"
                className={`group-item${activeGroup === null ? ' is-active' : ''}`}
                data-focusable
                onClick={() => setActiveGroup(null)}
              >
                <List size={15} />
                <span className="grow">全部频道</span>
                <small>{source?.channel_count ?? 0}</small>
              </button>
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  role="listitem"
                  className={`group-item${activeGroup === g.id ? ' is-active' : ''}`}
                  data-focusable
                  title={g.name}
                  onClick={() => setActiveGroup(g.id)}
                >
                  <Radio size={15} />
                  <span className="grow">{g.name || '未分组'}</span>
                  <small>{g.channel_count}</small>
                </button>
              ))}
            </div>
          </aside>

          <div className="live-main">
            <div className="live-filter">
              <div className="search-input-wrap">
                <span className="search-input-icon">
                  <Search size={17} />
                </span>
                <input
                  className="input"
                  type="search"
                  data-focusable
                  data-autofocus={!sourcesLoading ? 'true' : undefined}
                  data-spatial-escape="down"
                  aria-label="搜索频道"
                  placeholder="搜索频道名称…"
                  value={keyword}
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(e) => setKeyword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && keyword) {
                      e.stopPropagation();
                      setKeyword('');
                    }
                  }}
                />
              </div>
              <span className="chip">
                {debouncedKw
                  ? `找到 ${total} 个频道`
                  : activeGroup != null
                    ? `${groups.find((g) => g.id === activeGroup)?.name ?? '分组'} · ${total} 个频道`
                    : `共 ${total} 个频道`}
              </span>
              {filtering && (
                <button type="button" className="btn btn-ghost btn-sm" data-focusable onClick={clearFilters}>
                  清空筛选
                </button>
              )}
            </div>

            {favRows.length > 0 && !debouncedKw && activeGroup === null && (
              <section aria-label="直播收藏">
                <div className="row between" style={{ marginBottom: 10 }}>
                  <span className="section-title" style={{ margin: 0 }}>
                    我的直播收藏
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    data-focusable
                    onClick={() => navigate({ name: 'favorites', tab: 'live' })}
                  >
                    查看全部
                  </button>
                </div>
                <div className="live-fav-list">
                  {favRows.map(({ fav, channel }) => (
                    <div key={fav.id} className="live-fav-row">
                      <button
                        type="button"
                        className="channel-card"
                        data-focusable
                        title={channel.name}
                        onClick={() => openChannel(channel)}
                      >
                        <ChannelLogo channel={channel} />
                        <span className="channel-name">
                          {channel.name}
                          {channel.group_name ? (
                            <small style={{ display: 'block', fontWeight: 500, opacity: 0.65 }}>{channel.group_name}</small>
                          ) : null}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        data-focusable
                        title="取消收藏"
                        aria-label={`取消收藏 ${channel.name}`}
                        disabled={favBusy != null}
                        onClick={() => void removeFavorite(fav)}
                      >
                        <Star size={16} fill="currentColor" style={{ color: 'var(--warning)' }} />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {chError ? (
              <StateView
                kind="network"
                title="无法加载频道列表"
                description={chError}
                actions={
                  <button
                    type="button"
                    className="btn btn-primary"
                    data-focusable
                    data-autofocus
                    onClick={() => void fetchChannels(1, false)}
                  >
                    <RefreshCw size={16} />
                    重试
                  </button>
                }
              />
            ) : chLoading && channels.length === 0 ? (
              <LoadingBlock label="正在加载频道…" />
            ) : channels.length === 0 ? (
              filtering ? (
                <StateView
                  kind="search"
                  title="没有找到匹配的频道"
                  description={
                    debouncedKw
                      ? `没有名称包含「${debouncedKw}」的频道，可以尝试更短的关键词或清空筛选。`
                      : '该分组下没有频道，可以切换到其他分组查看。'
                  }
                  actions={
                    <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={clearFilters}>
                      清空筛选
                    </button>
                  }
                />
              ) : (
                <StateView
                  kind="empty"
                  title="该直播源还没有频道"
                  description="可以刷新该直播源，或重新导入订阅以更新频道列表。"
                  actions={
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        data-focusable
                        data-autofocus
                        onClick={() => setReloadKey((k) => k + 1)}
                      >
                        <RefreshCw size={16} />
                        刷新直播源
                      </button>
                      <button type="button" className="btn btn-soft" data-focusable onClick={() => setImportOpen(true)}>
                        <Plus size={16} />
                        重新导入
                      </button>
                    </>
                  }
                />
              )
            ) : (
              <>
                <div className="channel-grid fade-in">
                  {channels.map((ch, i) => {
                    const fav = favMap.get(ch.id);
                    return (
                      <div key={ch.id} style={{ position: 'relative' }}>
                        <button
                          type="button"
                          className="channel-card"
                          style={{ width: '100%' }}
                          data-focusable
                          data-autofocus={favAutofocus && i === 0 ? 'true' : undefined}
                          title={`${ch.name}${ch.group_name ? ` · ${ch.group_name}` : ''}`}
                          onClick={() => openChannel(ch)}
                        >
                          <ChannelLogo channel={ch} />
                          <span className="channel-name">
                            {ch.name}
                            {ch.group_name ? (
                              <small style={{ display: 'block', fontWeight: 500, opacity: 0.65 }}>{ch.group_name}</small>
                            ) : null}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="icon-btn channel-star"
                          data-focusable
                          title={fav ? '取消收藏频道' : '收藏频道'}
                          aria-label={fav ? `取消收藏 ${ch.name}` : `收藏 ${ch.name}`}
                          aria-pressed={Boolean(fav)}
                          disabled={favBusy === ch.id}
                          style={fav ? undefined : { color: 'var(--text-tertiary)' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            void toggleFavorite(ch);
                          }}
                        >
                          <Star size={15} fill={fav ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    );
                  })}
                </div>
                {hasMore ? (
                  <div className="load-more">
                    {loadingMore ? (
                      <LoadingBlock label="正在加载更多频道…" />
                    ) : (
                      <button
                        type="button"
                        className="btn btn-soft"
                        data-focusable
                        onClick={() => void fetchChannels(page + 1, true)}
                      >
                        加载更多频道
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="end-note">
                    已显示全部 {channels.length} 个频道{filtering ? `（共 ${total} 个匹配）` : ''}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {importOpen && <LiveImportModal onClose={() => setImportOpen(false)} onImported={onImported} />}
    </div>
  );
}
