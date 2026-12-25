import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Clock3, RefreshCw, Search as SearchIcon, X } from 'lucide-react';
import { PosterCard, WideCard } from '../components/Poster';
import { Shelf } from '../components/Shelf';
import { LoadingBlock, PosterSkeletons, Segmented, StateView } from '../components/ui';
import { call, errorMessage, listenEvent } from '../lib/ipc';
import { itemKindOf } from '../lib/catalog';
import { formatTime, isFinished, progressRatio, timeAgo } from '../lib/format';
import { titleIdentity } from '../lib/playback';
import { useStore } from '../store';
import type { CollectionKind, Favorite, MediaItem, Page, SearchChunkEvent, SearchResult, SiteSearchStatus, WatchHistory } from '../types';

const PAGE_SIZE = 40;
const RECENT_KEY = 'sleetv:recent-searches';
const RECENT_LIMIT = 8;

type Scope = 'all' | CollectionKind;

const SCOPE_LABEL: Record<Scope, string> = { all: '全部', movie: '电影', series: '剧集', anime: '动漫' };

/** In-memory snapshot so returning to 搜索 keeps the conditions and results. */
interface SearchSnapshot {
  keyword: string;
  siteKey: string;
  submitted: string;
  result: SearchResult | null;
  chunks: Record<string, SearchChunkEvent>;
  scope: Scope;
  page: number;
}
let lastSnapshot: SearchSnapshot | null = null;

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
  const { enabledSites, navigate, openPlayer, toast, libraryVersion } = useStore();
  const hasInitial = Boolean(initialKeyword && initialKeyword.trim());
  const boot = hasInitial ? null : lastSnapshot;

  const [keyword, setKeyword] = useState(initialKeyword ?? boot?.keyword ?? '');
  const [siteKey, setSiteKey] = useState(initialSiteKey ?? (hasInitial ? '' : boot?.siteKey ?? ''));
  const [submitted, setSubmitted] = useState(hasInitial ? '' : boot?.submitted ?? '');
  const [searching, setSearching] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [chunks, setChunks] = useState<Record<string, SearchChunkEvent>>(hasInitial ? {} : boot?.chunks ?? {});
  const [result, setResult] = useState<SearchResult | null>(hasInitial ? null : boot?.result ?? null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(hasInitial ? 1 : boot?.page ?? 1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [recent, setRecent] = useState<string[]>(readRecent);
  const [scope, setScope] = useState<Scope>(hasInitial ? 'all' : boot?.scope ?? 'all');
  const [history, setHistory] = useState<WatchHistory[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const ridRef = useRef<string>('');
  const searchingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastQueryRef = useRef<{ keyword: string; siteKey: string }>({
    keyword: hasInitial ? initialKeyword ?? '' : boot?.submitted || boot?.keyword || '',
    siteKey: hasInitial ? initialSiteKey ?? '' : boot?.siteKey ?? '',
  });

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

  // Keep the snapshot in sync once a search settles.
  useEffect(() => {
    if (searching) return;
    lastSnapshot = { keyword, siteKey, submitted, result, chunks, scope, page };
  }, [keyword, siteKey, submitted, result, chunks, scope, page, searching]);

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
      setScope('all');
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

  // Idle-state data: continue watching + quick suggestions from 片单.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [hist, favs] = await Promise.all([
        call<Page<WatchHistory>>('history_list', { page: 1, pageSize: 12 }).catch(() => null),
        call<Page<Favorite>>('favorite_list', { targetType: 'vod', page: 1, pageSize: 24 }).catch(() => null),
      ]);
      if (cancelled) return;
      setHistory((hist?.items ?? []).filter((h) => h.available !== false));
      const seen = new Set<string>();
      const titles: string[] = [];
      for (const f of favs?.items ?? []) {
        const t = (f.title || '').trim();
        if (!t || seen.has(t)) continue;
        seen.add(t);
        titles.push(t);
        if (titles.length >= 8) break;
      }
      setSuggestions(titles);
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [libraryVersion]);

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

  const resetSearch = () => {
    if (searchingRef.current && ridRef.current) {
      call('catalog_search_cancel', { requestId: ridRef.current }).catch(() => {});
    }
    ridRef.current = '';
    searchingRef.current = false;
    setKeyword('');
    setSubmitted('');
    setResult(null);
    setChunks({});
    setError(null);
    setSearching(false);
    setScope('all');
    lastSnapshot = null;
    inputRef.current?.focus();
  };

  const removeRecent = (kw: string) => {
    setRecent((prev) => {
      const next = prev.filter((k) => k !== kw);
      persistRecent(next);
      return next;
    });
  };

  const clearRecent = () => {
    setRecent([]);
    persistRecent([]);
  };

  const runKeyword = (kw: string) => {
    setKeyword(kw);
    void runSearch(kw, siteKey, 1, false);
  };

  // Continue watching in idle state: one per work, unfinished, newest first.
  const continueList = useMemo(() => {
    const seen = new Set<string>();
    const out: WatchHistory[] = [];
    for (const h of history) {
      const id = titleIdentity(h.item);
      if (seen.has(id)) continue;
      seen.add(id);
      if (isFinished(h.position_sec, h.duration_sec) || !(h.position_sec > 1)) continue;
      out.push(h);
      if (out.length >= 8) break;
    }
    return out;
  }, [history]);

  const chunkList = useMemo(() => Object.values(chunks), [chunks]);
  const doneCount = chunkList.filter((c) => c.status !== 'running').length;
  const totalSites = useMemo(() => {
    const t = chunkList.reduce((m, c) => Math.max(m, c.total || 0), 0);
    return t || (siteKey ? 1 : enabledSites.length);
  }, [chunkList, siteKey, enabledSites.length]);

  const items = useMemo(() => result?.items ?? [], [result]);
  const totalDeduped = result?.total_deduped ?? items.length;
  const canLoadMore = Boolean(result) && !searching && items.length < totalDeduped;

  const kindCounts = useMemo(() => {
    const counts: Record<CollectionKind, number> = { movie: 0, series: 0, anime: 0 };
    for (const it of items) {
      const k = itemKindOf(it);
      if (k) counts[k]++;
    }
    return counts;
  }, [items]);

  const scopeOptions = useMemo(() => {
    const opts: Array<{ value: Scope; label: string }> = [{ value: 'all', label: `全部 ${items.length}` }];
    (['movie', 'series', 'anime'] as const).forEach((k) => {
      if (kindCounts[k] > 0) opts.push({ value: k, label: `${SCOPE_LABEL[k]} ${kindCounts[k]}` });
    });
    return opts;
  }, [items.length, kindCounts]);

  const filteredItems = useMemo(
    () => (scope === 'all' ? items : items.filter((it) => itemKindOf(it) === scope)),
    [items, scope],
  );

  const openDetail = (item: MediaItem) => {
    navigate({ name: 'detail', siteId: item.site_id, itemKey: item.key, item });
  };

  const showIdle = !submitted && !searching && !result;
  const showScopeBar = Boolean(result) && items.length > 0 && scopeOptions.length > 1;

  const resultsSummary = (() => {
    if (!result) return '';
    const parts: string[] = [];
    if (scope === 'all') {
      parts.push(`${result.total_deduped} 部结果`);
      if (result.total_raw > result.total_deduped) parts.push(`原始 ${result.total_raw} 条，已按作品合并重复`);
    } else {
      parts.push(`${filteredItems.length} 部${SCOPE_LABEL[scope]}（共 ${result.total_deduped} 部结果）`);
    }
    parts.push('按相关度排序');
    if (result.failed_site_count > 0) parts.push(`${result.failed_site_count} 个站点未完成`);
    if (result.cancelled) parts.push('已取消');
    return parts.join(' · ');
  })();

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">搜索</h1>
          <div className="page-sub">
            {siteKey
              ? `仅在「${enabledSites.find((s) => s.key === siteKey)?.name ?? siteKey}」中搜索`
              : `在 ${enabledSites.length} 个已启用站点中同时搜索并合并同一作品`}
          </div>
        </div>
      </div>

      <form className="search-hero" onSubmit={onSubmit} role="search">
        <div className="search-input-wrap">
          <span className="search-input-icon">
            <SearchIcon size={20} />
          </span>
          <input
            ref={inputRef}
            className="search-input"
            type="search"
            placeholder="搜索影片、剧集、动漫…"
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
          aria-label="限制搜索的站点"
          title="限制搜索的站点"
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

      {/* ----- idle state: recent searches, suggestions, continue watching ----- */}
      {showIdle && (
        <div className="search-idle fade-in">
          {recent.length > 0 && (
            <section className="search-recent-block" aria-label="最近搜索">
              <div className="search-idle-head">
                <h3>
                  <Clock3 size={15} />
                  最近搜索
                </h3>
                <button type="button" className="link-btn" data-focusable onClick={clearRecent}>
                  清空全部
                </button>
              </div>
              <div className="recent-chips">
                {recent.map((k) => (
                  <span className="recent-chip" key={k}>
                    <button
                      type="button"
                      className="recent-chip-main"
                      data-focusable
                      onClick={() => runKeyword(k)}
                      title={`搜索「${k}」`}
                    >
                      {k}
                    </button>
                    <button
                      type="button"
                      className="recent-chip-x"
                      data-focusable
                      aria-label={`删除最近搜索 ${k}`}
                      title="删除这条记录"
                      onClick={() => removeRecent(k)}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            </section>
          )}

          {suggestions.length > 0 && (
            <section className="search-suggest-block" aria-label="片单推荐搜索">
              <div className="search-idle-head">
                <h3>片单里的作品</h3>
              </div>
              <div className="chips-scroll" data-shelf>
                {suggestions.map((t) => (
                  <button key={t} type="button" className="chip-btn" data-focusable onClick={() => runKeyword(t)}>
                    {t}
                  </button>
                ))}
              </div>
            </section>
          )}

          {continueList.length > 0 && (
            <Shelf title="继续观看" subtitle="从上次的位置继续，或换个来源搜索">
              {continueList.map((h, i) => {
                const ep = h.episode_name || (h.line_name ? h.line_name : '继续播放');
                const ratio = progressRatio(h.position_sec, h.duration_sec);
                const timePart =
                  h.duration_sec > 0
                    ? `${formatTime(h.position_sec)} / ${formatTime(h.duration_sec)}`
                    : formatTime(h.position_sec);
                return (
                  <WideCard
                    key={`${h.id}:${h.item.site_id}:${h.item.key}`}
                    item={h.item}
                    episodeLabel={ep}
                    timeLabel={`${timePart} · ${timeAgo(h.updated_at)}`}
                    subLabel={[h.item.site_name || h.line_name, timeAgo(h.updated_at)].filter(Boolean).join(' · ')}
                    progress={ratio}
                    autoFocus={i === 0 && !keyword}
                    onOpen={() => {
                      if (h.available === false) {
                        toast(`「${h.item.title}」的原来源暂不可用，已为你搜索其他可用来源`, 'info');
                        runKeyword(h.item.title);
                        return;
                      }
                      openPlayer({
                        kind: 'vod',
                        item: h.item,
                        lineIndex: h.line_index,
                        episodeIndex: h.episode_index,
                        startPosition: h.position_sec,
                        skipResumePrompt: true,
                      });
                    }}
                  />
                );
              })}
            </Shelf>
          )}

          {recent.length === 0 && suggestions.length === 0 && continueList.length === 0 && (
            <StateView
              kind="search"
              title="搜索你喜欢的影片"
              description={
                enabledSites.length > 0
                  ? '输入片名或关键词后按回车，应用会同时查询所有已启用的站点，实时显示每个站点的进度，并把同一作品合并展示来源数量。'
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
          )}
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
          {!searching && result && <span className="search-tip">{resultsSummary}</span>}
        </div>
      )}

      {showScopeBar && result && (
        <div className="search-scope-row">
          <Segmented
            ariaLabel="结果类型"
            compact
            value={scope}
            onChange={(v) => setScope(v)}
            options={scopeOptions.map((o) => ({ value: o.value, label: o.label }))}
          />
          {scope !== 'all' && (
            <span className="search-tip">
              仅显示当前已加载结果中的{SCOPE_LABEL[scope]}，加载更多可能还有同类内容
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
            <>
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
              <button type="button" className="btn btn-soft" data-focusable onClick={resetSearch}>
                重新输入关键词
              </button>
            </>
          }
        />
      ) : result && items.length === 0 && !searching ? (
        <StateView
          kind="search"
          title={`没有找到与「${submitted}」相关的内容`}
          description="可以尝试更简短的关键词、去掉标点，或切换到全部站点重新搜索。"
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
                className={`btn ${siteKey ? 'btn-soft' : 'btn-primary'}`}
                data-focusable
                data-autofocus={!siteKey ? 'true' : undefined}
                onClick={() => {
                  inputRef.current?.focus();
                  inputRef.current?.select();
                }}
              >
                修改关键词
              </button>
              <button type="button" className="btn btn-ghost" data-focusable onClick={resetSearch}>
                清空搜索
              </button>
            </>
          }
        />
      ) : result && items.length > 0 && filteredItems.length === 0 ? (
        <StateView
          kind="empty"
          title={`当前已加载结果中没有${SCOPE_LABEL[scope]}`}
          description="可以切换回「全部」，或加载更多结果。"
          actions={
            <>
              <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={() => setScope('all')}>
                查看全部结果
              </button>
              {canLoadMore && (
                <button
                  type="button"
                  className="btn btn-soft"
                  data-focusable
                  onClick={() => void runSearch(lastQueryRef.current.keyword, lastQueryRef.current.siteKey, page + 1, true)}
                >
                  加载更多结果
                </button>
              )}
            </>
          }
        />
      ) : result && items.length > 0 ? (
        <>
          <div className="poster-grid fade-in">
            {filteredItems.map((it, i) => (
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
      ) : null}
    </div>
  );
}
