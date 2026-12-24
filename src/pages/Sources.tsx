import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Braces,
  ChevronDown,
  ChevronUp,
  Database,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import { ImportModal } from '../components/ImportModal';
import { CopyButton, LoadingBlock, Modal, StateView, Switch } from '../components/ui';
import { call, errorCode, errorMessage, listenEvent } from '../lib/ipc';
import { formatDateTime, timeAgo } from '../lib/format';
import { useStore } from '../store';
import type {
  ConfigSourceImportResult,
  ConfigSourceView,
  ImportProgressEvent,
  SiteView,
} from '../types';

interface ProbeResult {
  available: boolean;
  reason?: string;
  latency_ms?: number;
}

function parseStatusMeta(status: string, hasError?: string | null): { label: string; tone: 'warning' | 'danger' } | null {
  const s = (status || '').toLowerCase();
  if (!s || s === 'ok' || s === 'success' || s === 'done') return null;
  if (s === 'partial' || s === 'partial_success' || s === 'warning') return { label: '部分解析失败', tone: 'warning' };
  if (s === 'failed' || s === 'error' || s === 'fail') return { label: '解析失败', tone: 'danger' };
  if (hasError) return { label: '解析异常', tone: 'warning' };
  return { label: status, tone: 'warning' };
}

function apiTypeLabel(t: number): string {
  if (t === 0) return 'JSON 接口';
  if (t === 1) return 'XML 接口';
  return `接口类型 ${t}`;
}

function prettyJson(raw: string): string {
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

function truncate(s: string, n: number): string {
  const t = s.trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

// ---------------------------------------------------------------------------
// Rename modal
// ---------------------------------------------------------------------------

function RenameModal({ source, onClose, onDone }: { source: ConfigSourceView; onClose: () => void; onDone: () => void }) {
  const { toast } = useStore();
  const [name, setName] = useState(source.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const save = async () => {
    const n = name.trim();
    if (!n || busy || n === source.name) {
      if (n === source.name) onClose();
      return;
    }
    if (Array.from(n).length > 80) {
      setError('名称不能超过 80 个字符');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await call('config_source_update', { id: source.id, name: n });
      toast('已修改配置源名称', 'success');
      onDone();
      onClose();
    } catch (e) {
      if (mountedRef.current) setError(errorCode(e) === 1005 ? '已存在同名配置源，请换一个名称。' : errorMessage(e));
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  return (
    <Modal
      size="narrow"
      title="重命名配置源"
      closable={!busy}
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <>
          <button type="button" className="btn btn-soft" data-focusable disabled={busy} onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-focusable
            data-autofocus
            disabled={busy || !name.trim()}
            onClick={() => void save()}
          >
            {busy ? '正在保存…' : '保存'}
          </button>
        </>
      }
    >
      <div className="import-body">
        <div className="field">
          <label className="field-label" htmlFor="rename-source-input">
            显示名称
          </label>
          <input
            id="rename-source-input"
            className="input"
            data-focusable
            value={name}
            maxLength={80}
            disabled={busy}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void save();
              }
            }}
          />
          {error && <span className="field-error">{error}</span>}
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Raw JSON modal
// ---------------------------------------------------------------------------

function RawJsonModal({ source, onClose }: { source: ConfigSourceView; onClose: () => void }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState('');

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    call<{ raw_json: string }>('config_source_raw_json', { id: source.id })
      .then((r) => {
        if (!cancelled) setText(prettyJson(r?.raw_json ?? ''));
      })
      .catch((e) => {
        if (!cancelled) setError(errorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [source.id]);

  useEffect(() => load(), [load]);

  return (
    <Modal
      size="wide"
      title={`原始 JSON · ${source.name}`}
      closable
      onClose={onClose}
      icon={
        <div className="state-icon accent" style={{ width: 36, height: 36, borderRadius: 11, marginBottom: 0 }}>
          <Braces size={17} />
        </div>
      }
      footer={
        <>
          <button type="button" className="btn btn-soft" data-focusable onClick={() => load()}>
            <RefreshCw size={15} />
            重新读取
          </button>
          <CopyButton text={text} label="复制全部 JSON" />
          <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={onClose}>
            关闭
          </button>
        </>
      }
    >
      <div className="import-body">
        {loading ? (
          <LoadingBlock label="正在读取原始配置…" />
        ) : error ? (
          <div className="error-box">{error}</div>
        ) : (
          <>
            <pre className="raw-json" tabIndex={0} data-focusable>
              {text || '（空）'}
            </pre>
            <div className="field-hint">
              内容仅在本机保存与显示。应用不会执行配置中的脚本、JAR 或任何可执行代码。
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Source card
// ---------------------------------------------------------------------------

function SourceCard({
  source,
  isActive,
  onChanged,
}: {
  source: ConfigSourceView;
  isActive: boolean;
  onChanged: () => void;
}) {
  const { toast, confirm, setActiveSource, refreshMeta, bumpCatalog } = useStore();
  const [expanded, setExpanded] = useState(isActive);
  const [sites, setSites] = useState<SiteView[]>([]);
  const [sitesLoading, setSitesLoading] = useState(false);
  const [sitesError, setSitesError] = useState<string | null>(null);
  const [sitesReload, setSitesReload] = useState(0);

  const [refreshing, setRefreshing] = useState(false);
  const [progress, setProgress] = useState<ImportProgressEvent | null>(null);
  const refreshRidRef = useRef('');
  const refreshUnRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);

  const [renaming, setRenaming] = useState(false);
  const [rawOpen, setRawOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [activating, setActivating] = useState(false);
  const [probingId, setProbingId] = useState<number | null>(null);
  const [probeResults, setProbeResults] = useState<Record<number, ProbeResult>>({});
  const [siteBusyId, setSiteBusyId] = useState<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      refreshUnRef.current?.();
    };
  }, []);

  // Load sites whenever expanded / source refreshed / reload requested.
  useEffect(() => {
    if (!expanded) return;
    let cancelled = false;
    setSitesLoading(true);
    setSitesError(null);
    call<SiteView[]>('site_list', { configSourceId: source.id, includeDisabled: true })
      .then((list) => {
        if (!cancelled) setSites(list ?? []);
      })
      .catch((e) => {
        if (!cancelled) {
          setSitesError(errorMessage(e));
          setSites([]);
        }
      })
      .finally(() => {
        if (!cancelled) setSitesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [expanded, source.id, source.last_refresh_at, sitesReload]);

  // Listen to import progress while a refresh is running.
  useEffect(() => {
    if (!refreshing) return;
    let disposed = false;
    (async () => {
      const un = await listenEvent<ImportProgressEvent>('config:import-progress', (p) => {
        if (disposed || !p) return;
        if (p.request_id && p.request_id === refreshRidRef.current) setProgress(p);
      });
      if (disposed) un();
      else refreshUnRef.current = un;
    })();
    return () => {
      disposed = true;
      refreshUnRef.current?.();
      refreshUnRef.current = null;
    };
  }, [refreshing]);

  const refresh = async () => {
    if (refreshing) return;
    const rid = `src-refresh-${source.id}-${Date.now()}`;
    refreshRidRef.current = rid;
    setRefreshing(true);
    setProgress(null);
    try {
      const res = await call<ConfigSourceImportResult>('config_source_refresh', { id: source.id, requestId: rid });
      if (!mountedRef.current) return;
      const r = res.config_source;
      toast(
        `已刷新「${r.name}」：${res.site_count} 个站点${res.unavailable_site_count > 0 ? `（${res.unavailable_site_count} 个暂不可用）` : ''}${res.live_count > 0 ? `，${res.live_count} 个直播源` : ''}`,
        'success',
      );
      setSitesReload((k) => k + 1);
      setProbeResults({});
      onChanged();
    } catch (e) {
      if (mountedRef.current) toast(`刷新失败：${errorMessage(e)}`, 'error');
    } finally {
      if (mountedRef.current) {
        setRefreshing(false);
        setProgress(null);
      }
    }
  };

  const toggleEnabled = async (next: boolean) => {
    if (toggling) return;
    setToggling(true);
    try {
      await call('config_source_update', { id: source.id, enabled: next });
      toast(next ? `已启用「${source.name}」` : `已停用「${source.name}」`, 'info');
      onChanged();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      if (mountedRef.current) setToggling(false);
    }
  };

  const revokeTls = async (next: boolean) => {
    if (toggling) return;
    if (!next) {
      const ok = await confirm({
        title: '撤销 TLS 风险确认',
        message: '关闭后，该配置源在刷新或访问时将恢复严格的 HTTPS 证书校验；若其证书仍不受信任，刷新可能会失败。',
        confirmText: '恢复严格校验',
        cancelText: '取消',
        danger: false,
      });
      if (!ok) return;
    }
    setToggling(true);
    try {
      await call('config_source_update', { id: source.id, tlsRiskAcknowledged: next });
      toast(next ? '已记录该配置源的 TLS 风险确认' : '已恢复严格 TLS 校验', 'info');
      onChanged();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      if (mountedRef.current) setToggling(false);
    }
  };

  const remove = async () => {
    if (deleting) return;
    const liveNote = source.live_count > 0 ? `，以及关联的 ${source.live_count} 个直播源` : '';
    const ok = await confirm({
      title: '删除配置源',
      message: `将删除「${source.name}」及其 ${source.site_count} 个站点${liveNote}。该操作不可撤销，收藏与观看历史不受影响。`,
      confirmText: '删除配置源',
      cancelText: '取消',
      danger: true,
    });
    if (!ok) return;
    setDeleting(true);
    try {
      await call('config_source_delete', { id: source.id });
      toast(`已删除配置源「${source.name}」`, 'info');
      await refreshMeta();
      bumpCatalog();
      onChanged();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      if (mountedRef.current) setDeleting(false);
    }
  };

  const activate = async () => {
    if (activating || isActive) return;
    setActivating(true);
    try {
      await setActiveSource(source.id);
      toast(`已切换当前配置源为「${source.name}」`, 'success');
      onChanged();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      if (mountedRef.current) setActivating(false);
    }
  };

  const probeSite = async (site: SiteView) => {
    if (probingId != null) return;
    setProbingId(site.id);
    try {
      const rid = `probe-${site.id}-${Date.now()}`;
      const res = await call<ProbeResult>('site_probe', { id: site.id, requestId: rid });
      const result: ProbeResult = {
        available: Boolean(res?.available),
        reason: res?.reason ?? undefined,
        latency_ms: res?.latency_ms ?? 0,
      };
      if (!mountedRef.current) return;
      setProbeResults((prev) => ({ ...prev, [site.id]: result }));
      setSites((prev) =>
        prev.map((s) =>
          s.id === site.id ? { ...s, available: result.available, unavailable_reason: result.available ? null : result.reason ?? s.unavailable_reason } : s,
        ),
      );
      if (result.available) toast(`「${site.name}」可用（${result.latency_ms ?? 0} ms）`, 'success');
      else toast(`「${site.name}」不可用${result.reason ? `：${result.reason}` : ''}`, 'error');
    } catch (e) {
      if (mountedRef.current) toast(`检测失败：${errorMessage(e)}`, 'error');
    } finally {
      if (mountedRef.current) setProbingId(null);
    }
  };

  const toggleSite = async (site: SiteView, next: boolean) => {
    if (siteBusyId != null) return;
    setSiteBusyId(site.id);
    try {
      const updated = await call<SiteView>('site_update', { id: site.id, enabled: next });
      if (!mountedRef.current) return;
      setSites((prev) => prev.map((s) => (s.id === site.id ? updated ?? { ...s, enabled: next } : s)));
      toast(next ? `已启用站点「${site.name}」` : `已停用站点「${site.name}」`, 'info');
      await refreshMeta();
      bumpCatalog();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      if (mountedRef.current) setSiteBusyId(null);
    }
  };

  const statusMeta = parseStatusMeta(source.parse_status, source.parse_error);
  const enabledCount = sites.filter((s) => s.enabled).length;
  const unavailableCount = sites.filter((s) => !s.available).length;
  const typeLabel = source.source_type === 'url' ? '网络地址' : source.source_type === 'local' ? '本地文件' : source.source_type;

  return (
    <section className={`source-card${isActive ? ' is-active' : ''}${source.enabled ? '' : ' is-disabled'}`}>
      <div className="source-head">
        <div className="source-icon" aria-hidden="true">
          <Database size={19} />
        </div>
        <div className="source-heading">
          <div className="source-title">
            <span>{source.name}</span>
            {isActive && source.enabled && <span className="chip chip-accent">使用中</span>}
            {!source.enabled && <span className="chip">已停用</span>}
            {statusMeta && (
              <span className={`chip chip-${statusMeta.tone}`} title={source.parse_error || undefined}>
                {statusMeta.tone === 'danger' && <TriangleAlert size={12} />}
                {statusMeta.label}
              </span>
            )}
            {source.tls_risk_acknowledged && <span className="chip chip-warning">TLS 风险已确认</span>}
          </div>
          <div className="source-sub">
            <span style={{ maxWidth: 440, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={source.location}>
              {source.location || typeLabel}
            </span>
            <span>· {typeLabel}</span>
            <span>
              · {source.site_count} 个站点
              {source.unavailable_site_count > 0 ? `（${source.unavailable_site_count} 个暂不可用）` : ''}
            </span>
            {source.live_count > 0 && <span>· {source.live_count} 个直播源</span>}
            <span>· {source.last_refresh_at ? `刷新于 ${timeAgo(source.last_refresh_at)}` : '尚未刷新'}</span>
          </div>
        </div>

        <div className="source-actions">
          {!isActive && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              data-focusable
              disabled={!source.enabled || activating || toggling}
              title={!source.enabled ? '请先启用该配置源' : '设为当前配置源'}
              onClick={() => void activate()}
            >
              {activating ? <span className="spinner sm" /> : null}
              设为当前
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            data-focusable
            disabled={refreshing}
            title="重新拉取并解析该配置"
            onClick={() => void refresh()}
          >
            {refreshing ? <span className="spinner sm" /> : <RefreshCw size={14} />}
            {refreshing
              ? progress
                ? progress.phase === 'parse'
                  ? '正在解析…'
                  : progress.phase === 'done'
                    ? '即将完成…'
                    : '正在拉取…'
                : '刷新中…'
              : '刷新'}
          </button>
          <button
            type="button"
            className="icon-btn"
            data-focusable
            title="重命名"
            aria-label={`重命名 ${source.name}`}
            onClick={() => setRenaming(true)}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            data-focusable
            title="查看原始 JSON"
            aria-label={`查看 ${source.name} 的原始 JSON`}
            onClick={() => setRawOpen(true)}
          >
            <Braces size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            data-focusable
            title="删除配置源"
            aria-label={`删除配置源 ${source.name}`}
            disabled={deleting}
            onClick={() => void remove()}
          >
            {deleting ? <span className="spinner sm" /> : <Trash2 size={15} />}
          </button>
          <Switch
            checked={source.enabled}
            label={`${source.enabled ? '停用' : '启用'}配置源 ${source.name}`}
            disabled={toggling || deleting}
            onChange={(next) => void toggleEnabled(next)}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            data-focusable
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            {expanded ? '收起' : `站点 (${source.site_count})`}
          </button>
        </div>
      </div>

      {refreshing && (
        <div className="progress-box">
          <div className={`progress-step${progress?.phase === 'fetch' || !progress ? ' active' : ' done'}`}>
            <span className="step-idx">{progress && progress.phase !== 'fetch' ? '✓' : '1'}</span>
            <span>拉取配置内容{progress && progress.percent > 0 && progress.phase === 'fetch' ? ` · ${progress.percent}%` : ''}</span>
            {(!progress || progress.phase === 'fetch') && <span className="dot-pulse" />}
          </div>
          <div className={`progress-step${progress?.phase === 'parse' ? ' active' : progress?.phase === 'done' ? ' done' : ''}`}>
            <span className="step-idx">{progress?.phase === 'done' ? '✓' : '2'}</span>
            <span>解析站点与直播源</span>
            {progress?.phase === 'parse' && <span className="dot-pulse" />}
          </div>
          <div className={`progress-step${progress?.phase === 'done' ? ' active' : ''}`}>
            <span className="step-idx">3</span>
            <span>写入本地数据库</span>
          </div>
        </div>
      )}

      {!expanded ? (
        <div className="source-body-collapsed">
          <span className="chip">{enabledCount} / {source.site_count} 个站点启用</span>
          {unavailableCount > 0 && <span className="chip chip-warning">{unavailableCount} 个站点不可用</span>}
          {source.live_count > 0 && <span className="chip">{source.live_count} 个直播源</span>}
          {source.parse_error && (
            <span className="chip chip-danger" title={source.parse_error}>
              解析异常：{truncate(source.parse_error, 36)}
            </span>
          )}
          {source.tls_risk_acknowledged && <span className="chip chip-warning">仅该配置源放行不安全 TLS</span>}
        </div>
      ) : (
        <div className="source-body">
          {source.parse_error && (
            <div className="error-box">
              <b>解析异常：</b>
              {source.parse_error}
            </div>
          )}

          {source.tls_risk_acknowledged && (
            <div className="row between" style={{ gap: 12, flexWrap: 'wrap' }}>
              <div className="tls-note grow">
                已对此配置源确认 TLS 风险：访问该配置地址时允许不受信任的证书。<strong>仅影响该配置源</strong>，应用不提供全局 TLS 开关。
              </div>
              <div className="row" style={{ gap: 8 }}>
                <span className="setting-desc" style={{ margin: 0 }}>
                  保持确认
                </span>
                <Switch
                  checked={source.tls_risk_acknowledged}
                  label="仅对该配置源放行不安全 TLS"
                  disabled={toggling}
                  onChange={(next) => void revokeTls(next)}
                />
              </div>
            </div>
          )}

          {sitesLoading && sites.length === 0 ? (
            <LoadingBlock label="正在加载站点…" />
          ) : sitesError ? (
            <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
              <div className="error-box grow">
                <b>无法加载站点：</b>
                {sitesError}
              </div>
              <button type="button" className="btn btn-soft btn-sm" data-focusable onClick={() => setSitesReload((k) => k + 1)}>
                <RefreshCw size={14} />
                重试
              </button>
            </div>
          ) : sites.length === 0 ? (
            <StateView
              kind="source-invalid"
              compact
              title="该配置源中没有可用站点"
              description="可以点击「刷新」重新拉取配置，或查看原始 JSON 确认配置内容。"
              actions={
                <button type="button" className="btn btn-soft btn-sm" data-focusable onClick={() => void refresh()} disabled={refreshing}>
                  <RefreshCw size={14} />
                  刷新配置
                </button>
              }
            />
          ) : (
            <div className="site-rows">
              {sites.map((site) => {
                const probe = probeResults[site.id];
                const probing = probingId === site.id;
                const busy = siteBusyId === site.id;
                const enabledForUse = site.enabled && source.enabled;
                return (
                  <div key={site.id} className={`site-row${enabledForUse ? '' : ' is-off'}`}>
                    <span className="site-row-name">
                      <span
                        className={`dot ${site.available ? 'ok' : 'err'}`}
                        title={site.available ? '可用' : site.unavailable_reason || '不可用'}
                      />
                      <span>{site.name}</span>
                      <span className="chip" style={{ height: 20, padding: '0 7px', fontSize: 11 }}>
                        {site.key}
                      </span>
                      {site.android_only_fields_ignored && (
                        <span className="chip chip-warning" style={{ height: 20, padding: '0 7px', fontSize: 11 }}>
                          已忽略 Android 专有字段
                        </span>
                      )}
                      {!site.enabled && (
                        <span className="chip" style={{ height: 20, padding: '0 7px', fontSize: 11 }}>
                          已停用
                        </span>
                      )}
                    </span>
                    <span className="site-row-meta">
                      <span>{apiTypeLabel(site.api_type)}</span>
                      <span>{site.searchable ? '可搜索' : '仅浏览'}</span>
                      {!site.available && (site.unavailable_reason || '暂不可用') && (
                        <span className="reason" title={site.unavailable_reason || ''}>
                          {site.unavailable_reason || '暂不可用'}
                        </span>
                      )}
                      {probe && (
                        <span style={{ color: probe.available ? 'var(--success)' : 'var(--warning)' }}>
                          {probe.available
                            ? `检测可用 · ${probe.latency_ms ?? 0} ms`
                            : `检测不可用${probe.reason ? `：${truncate(probe.reason, 30)}` : ''}`}
                        </span>
                      )}
                    </span>
                    <span className="site-row-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        data-focusable
                        disabled={probingId != null}
                        title="测试该站点是否可用"
                        onClick={() => void probeSite(site)}
                      >
                        {probing ? (
                          <>
                            <span className="spinner sm" />
                            检测中…
                          </>
                        ) : (
                          '检测'
                        )}
                      </button>
                      <Switch
                        checked={site.enabled}
                        label={`${site.enabled ? '停用' : '启用'}站点 ${site.name}`}
                        disabled={busy || deleting}
                        onChange={(next) => void toggleSite(site, next)}
                      />
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="field-hint row" style={{ gap: 6, flexWrap: 'wrap' }}>
            <span>添加于 {formatDateTime(source.created_at)}</span>
            {source.last_refresh_at ? <span>· 最近刷新 {formatDateTime(source.last_refresh_at)}</span> : null}
          </div>
        </div>
      )}

      {renaming && (
        <RenameModal
          source={source}
          onClose={() => setRenaming(false)}
          onDone={() => {
            onChanged();
          }}
        />
      )}
      {rawOpen && <RawJsonModal source={source} onClose={() => setRawOpen(false)} />}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Sources page
// ---------------------------------------------------------------------------

export function Sources() {
  const { sources, activeSource, refreshMeta, bumpCatalog, toast } = useStore();
  const [reloadKey, setReloadKey] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [reloading, setReloading] = useState(false);

  const reload = useCallback(async () => {
    setReloading(true);
    try {
      await refreshMeta();
      setReloadKey((k) => k + 1);
    } finally {
      setReloading(false);
    }
  }, [refreshMeta]);

  useEffect(() => {
    // Refresh once on mount so the list is always fresh when entering the page.
    void refreshMeta();
  }, [refreshMeta]);

  const enabledCount = sources.filter((s) => s.enabled).length;
  const activeId = activeSource ? activeSource.id : 0;

  const onImported = (res: ConfigSourceImportResult) => {
    toast(
      `已导入「${res.config_source.name}」：${res.site_count} 个站点${res.unavailable_site_count > 0 ? `（${res.unavailable_site_count} 个暂不可用）` : ''}`,
      'success',
    );
    void refreshMeta();
    bumpCatalog();
    setReloadKey((k) => k + 1);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">配置源</h1>
          <div className="page-sub">
            {sources.length === 0
              ? '导入你自己的 JSON 配置，站点与直播源都会保存在本机'
              : `${sources.length} 个配置源 · ${enabledCount} 个启用 · 站点与凭据仅保存在本机`}
          </div>
        </div>
        <div className="page-head-actions">
          <button
            type="button"
            className="icon-btn"
            data-focusable
            title="刷新列表"
            aria-label="刷新配置源列表"
            disabled={reloading}
            onClick={() => void reload()}
          >
            {reloading ? <span className="spinner sm" /> : <RefreshCw size={17} />}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-focusable
            data-autofocus
            onClick={() => setImportOpen(true)}
          >
            <Plus size={16} />
            导入配置源
          </button>
        </div>
      </div>

      {sources.length === 0 ? (
        <StateView
          kind="empty"
          title="还没有配置源"
          description="SleeTV 是空壳播放器，不内置任何站点或内容。请导入你自行准备的 JSON 配置（网络地址或本地文件），添加后即可在这里管理站点。"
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
                导入配置源
              </button>
            </>
          }
        />
      ) : (
        <div className="source-list fade-in" key={reloadKey}>
          {sources.map((s) => (
            <SourceCard
              key={s.id}
              source={s}
              isActive={s.id === activeId && s.enabled}
              onChanged={() => {
                void refreshMeta();
                bumpCatalog();
              }}
            />
          ))}
        </div>
      )}

      {importOpen && <ImportModal onClose={() => setImportOpen(false)} onImported={onImported} />}
    </div>
  );
}
