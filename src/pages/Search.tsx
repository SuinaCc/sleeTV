import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { RefreshCw, Search as SearchIcon, X } from 'lucide-react';
import { PosterCard } from '../components/Poster';
import { LoadingBlock, PosterSkeletons, StateView } from '../components/ui';
import { call, errorMessage, listenEvent } from '../lib/ipc';
import { useStore } from '../store';
import type { MediaItem, SearchChunkEvent, SearchResult, SiteSearchStatus } from '../types';

const PAGE_SIZE = 40;
const RECENT_KEY = 'sleetv:recent-searches';
const RECENT_LIMIT = 8;

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string').slice(0, RECENT_LIMIT);
    }
  } catch {
    /* ignore */
  }
  return [];
}

function persistRecent(keywords: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(keywords.slice(0, RECENT_LIMIT)));
  } catch {
    /* ignore */
  }
}

function statusToChunk(rid: string, s: SiteSearchStatus): SearchChunkEvent {
  return {
    request_id: rid,
    site_key: s.site_key,
    site_name: s.site_name,
    status: s.status,
    count: s.count,
    done: 0,
    total: 0,
  };
}

function chipClass(status: string, count: number): string {
  if (status === 'success') return count > 0 ? 'ok' : 'empty';
  if (status === 'timeout') return 'timeout';
  if (status === 'error') return 'error';
  return 'empty';
}

function chipText(c: SearchChunkEvent): string {
  if (c.status === 'success') return `${c.site_name} · ${c.count} 部`;
  if (c.status === 'timeout') return `${c.site_name} · 超时`;
  if (c.status === 'error') return `${c.site_name} · 失败`;
  if (c.status === 'cancelled') return `${c.site_name} · 已取消`;
  return c.site_name;
}

export function Search({ initialKeyword, initialSiteKey }: { initialKeyword?: string; initialSiteKey?: string }) {
  const { enabledSites, navigate } = useStore();
  const [keyword, setKeyword] = useState(initialKeyword ?? '');
  const [siteKey, setSiteKey] = useState(initialSiteKey ?? '');
  const [submitted, setSubmitted] = useState('');
  const [searching, setSearching] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [chunks, setChunks] = useState<Record<string, SearchChunkEvent>>({});
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [recent, setRecent] = useState<string[]>(readRecent);

  const ridRef = useRef<string>('');
  const searchingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastQueryRef = useRef<{ keyword: string; siteKey: string }>({ keyword: '', siteKey: '' });

  const cancelCurrent = useCallback(() => {
    if (!searchingRef.current || !ridRef.current) return;
    call('catalog_search_cancel', { requestId: ridRef.current }).catch(() => {});
  }, []);

  // Subscribe to per-site streaming results.
  useEffect(() => {
    let disposed = false;
    let un: (() => void) | null = null;
    (async () => {
      const fn = await listenEvent<SearchChunkEvent>('catalog:search-chunk', (p) => {
        if (disposed || !p || p.request_id !== ridRef.current) return;
        setChunks((prev) => ({ ...prev, [p.site_key]: p }));
      });
      if (disposed) fn();
      else un = fn;
    })();
    return () => {
      disposed = true;
      un?.();
    };
  }, []);

  // Cancel in-flight search on unmount.
  useEffect(() => {
    return () => {
      if (searchingRef.current && ridRef.current) {
        call('catalog_search_cancel', { requestId: ridRef.current }).catch(() => {});
      }
    };
  }, []);

  const runSearch = useCallback(async (kwRaw: string, key: string, pageNum: number, append: boolean) => {
    const kw = kwRaw.trim();
    if (!kw) return;
    if (!append && searchingRef.current && ridRef.current) {
      call('catalog_search_cancel', { requestId: ridRef.current }).catch(() => {});
    }
    const rid = `search-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    ridRef.current = rid;
    searchingRef.current = true;
    lastQueryRef.current = { keyword: kw, siteKey: key };
    setError(null);
    if (append) {
      setLoadingMore(true);
    } else {
      setSearching(true);
      setCancelling(false);
      setChunks({});
      setResult(null);
      setSubmitted(kw);
      setPage(1);
    }
    try {
      const res = await call<SearchResult>('catalog_search', {
        siteKey: key || undefined,
        keyword: kw,
        page: pageNum,
        pageSize: PAGE_SIZE,
        requestId: rid,
      });
      if (rid !== ridRef.current) return;
      // Seed per-site status from the final response so nothing is missing.
      setChunks((prev) => {
        const next = { ...prev };
        for (const s of res.site_status ?? []) {
          const seeded = statusToChunk(rid, s);
          next[s.site_key] = { ...seeded, ...(prev[s.site_key] ?? {}), status: s.status, count: s.count, site_name: s.site_name };
        }
        return next;
      });
      setResult((prev) => {
        if (!append || !prev) return res;
        const seen = new Set(prev.items.map((i) => `${i.site_id}:${i.key}`));
        const merged = [...prev.items, ...res.items.filter((i) => !seen.has(`${i.site_id}:${i.key}`))];
        return { ...prev, ...res, items: merged };
      });
      if (!append) {
        setRecent((prev) => {
          const next = [kw, ...prev.filter((k) => k !== kw)].slice(0, RECENT_LIMIT);
          persistRecent(next);
          return next;
        });
      }
      setPage(pageNum);
    } catch (e) {
      if (rid !== ridRef.current) return;
      setError(errorMessage(e));
    } finally {
      if (rid === ridRef.current) {
        searchingRef.current = false;
        setSearching(false);
        setCancelling(false);
        setLoadingMore(false);
      }
    }
  }, []);

  // Run the initial query from route params once.
  useEffect(() => {
    if (initialKeyword && initialKeyword.trim()) {
      void runSearch(initialKeyword, initialSiteKey ?? '', 1, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    const kw = keyword.trim();
    if (!kw) {
      inputRef.current?.focus();
      return;
    }
    void runSearch(kw, siteKey, 1, false);
  };

  const onCancel = () => {
    if (!searching) return;
    setCancelling(true);
    cancelCurrent();
  };

  const clearKeyword = () => {
    setKeyword('');
    inputRef.current?.focus();
  };

  const chunkList = useMemo(() => Object.values(chunks), [chunks]);
  const doneCount = chunkList.filter((c) => c.status !== 'running').length;
  const totalSites = useMemo(() => {
    const t = chunkList.reduce((m, c) => Math.max(m, c.total || 0), 0);
    return t || (siteKey ? 1 : enabledSites.length);
  }, [chunkList, siteKey, enabledSites.length]);

  const items = result?.items ?? [];
  const totalDeduped = result?.total_deduped ?? items.length;
  const canLoadMore = Boolean(result) && !searching && items.length < totalDeduped;

  const openDetail = (item: MediaItem) => {
    navigate({ name: 'detail', siteId: item.site_id, itemKey: item.key, item });
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">搜索</h1>
          <div className="page-sub">
            {siteKey
              ? `仅在「${enabledSites.find((s) => s.key === siteKey)?.name ?? siteKey}」中搜索`
              : `在 ${enabledSites.length} 个已启用站点中同时搜索`}
          </div>
        </div>
      </div>

      <form className="search-hero" onSubmit={onSubmit}>
        <div className="search-input-wrap">
          <span className="search-input-icon">
            <SearchIcon size={20} />
          </span>
          <input
            ref={inputRef}
            className="search-input"
            type="search"
            placeholder="搜索影片、剧集、演员…"
            value={keyword}
            spellCheck={false}
            autoComplete="off"
            data-focusable
            data-autofocus
            data-spatial-escape="down"
            aria-label="搜索关键词"
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && keyword) {
                e.stopPropagation();
                clearKeyword();
              }
            }}
          />
          {keyword && (
            <button type="button" className="icon-btn search-clear" onClick={clearKeyword} aria-label="清空关键词" tabIndex={-1}>
              <X size={17} />
            </button>
          )}
        </div>
        <select
          className="select"
          data-focusable
          aria-label="搜索站点"
          value={siteKey}
          style={{ height: 54, width: 150, borderRadius: 17, flex: 'none' }}
          onChange={(e) => setSiteKey(e.target.value)}
        >
          <option value="">全部站点</option>
          {enabledSites.map((s) => (
            <option key={s.id} value={s.key}>
              {s.name}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary search-submit" data-focusable disabled={!keyword.trim()}>
          <SearchIcon size={17} />
          搜索
        </button>
      </form>

      {recent.length > 0 && !submitted && (
        <div className="chips-scroll" aria-label="最近搜索">
          <span className="search-recent-label">最近搜索</span>
          {recent.map((k) => (
            <button
              key={k}
              type="button"
              className="chip-btn"
              data-focusable
              onClick={() => {
                setKeyword(k);
                void runSearch(k, siteKey, 1, false);
              }}
            >
              {k}
            </button>
          ))}
        </div>
      )}

      {(searching || chunkList.length > 0) && submitted && (
        <div className="search-status" aria-live="polite">
          {chunkList.map((c) => (
            <span key={c.site_key} className={`status-chip ${chipClass(c.status, c.count)}`} title={c.site_name}>
              {chipText(c)}
            </span>
          ))}
          {searching && (
            <span className="status-chip running">
              <span className="spinner sm" />
              {totalSites > 0 ? `搜索中 ${Math.min(doneCount, totalSites)}/${totalSites}` : '搜索中…'}
            </span>
          )}
          {searching && (
            <button type="button" className="btn btn-ghost btn-sm" data-focusable disabled={cancelling} onClick={onCancel}>
              {cancelling ? '正在停止…' : '停止搜索'}
            </button>
          )}
          {!searching && result && (
            <span className="search-tip" style={{ marginLeft: 4 }}>
              {result.total_deduped} 部结果
              {result.total_raw > result.total_deduped ? `（原始 ${result.total_raw} 条，已合并重复）` : ''}
              {result.failed_site_count > 0 ? ` · ${result.failed_site_count} 个站点未完成` : ''}
              {result.cancelled ? ' · 已取消' : ''}
            </span>
          )}
        </div>
      )}

      {searching && items.length === 0 && !error ? (
        <PosterSkeletons count={12} />
      ) : error && !result ? (
        <StateView
          kind="network"
          title="搜索失败"
          description={error}
          actions={
            <button
              type="button"
              className="btn btn-primary"
              data-focusable
              data-autofocus
              onClick={() => void runSearch(lastQueryRef.current.keyword, lastQueryRef.current.siteKey, 1, false)}
            >
              <RefreshCw size={16} />
              重试
            </button>
          }
        />
      ) : result && items.length === 0 && !searching ? (
        <StateView
          kind="search"
          title={`没有找到与「${submitted}」相关的内容`}
          description="可以尝试更简短的关键词、去掉标点，或切换到其他站点重新搜索。"
          actions={
            <>
              {siteKey ? (
                <button
                  type="button"
                  className="btn btn-soft"
                  data-focusable
                  data-autofocus
                  onClick={() => {
                    setSiteKey('');
                    void runSearch(submitted, '', 1, false);
                  }}
                >
                  在全部站点中搜索
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-primary"
                data-focusable
                onClick={() => {
                  inputRef.current?.focus();
                  inputRef.current?.select();
                }}
              >
                修改关键词
              </button>
            </>
          }
        />
      ) : result && items.length > 0 ? (
        <>
          <div className="poster-grid fade-in">
            {items.map((it, i) => (
              <PosterCard
                key={`${it.site_id}:${it.key}`}
                item={it}
                showSource
                autoFocus={i === 0}
                onOpen={openDetail}
              />
            ))}
          </div>
          {canLoadMore ? (
            <div className="load-more">
              {loadingMore ? (
                <LoadingBlock label="正在加载更多结果…" />
              ) : (
                <button
                  type="button"
                  className="btn btn-soft"
                  data-focusable
                  onClick={() => void runSearch(lastQueryRef.current.keyword, lastQueryRef.current.siteKey, page + 1, true)}
                >
                  加载更多结果
                </button>
              )}
            </div>
          ) : (
            <div className="end-note">已显示全部 {items.length} 部结果</div>
          )}
        </>
      ) : !searching ? (
        <StateView
          kind="search"
          title="搜索你喜欢的影片"
          description={
            enabledSites.length > 0
              ? '输入片名或关键词后按回车，应用会同时查询所有已启用的站点，并实时显示每个站点的进度。'
              : '当前没有启用的站点，请先导入配置源并启用站点。'
          }
          actions={
            enabledSites.length === 0 ? (
              <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => navigate({ name: 'sources' })}>
                前往配置源
              </button>
            ) : undefined
          }
        />
      ) : null}
    </div>
  );
}
