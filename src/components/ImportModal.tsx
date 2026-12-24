import { useEffect, useRef, useState } from 'react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import { Check, Database, FileJson, FolderOpen, Globe, RefreshCw, TriangleAlert } from 'lucide-react';
import { call, errorCode, errorMessage, isTauri, listenEvent, SleetError } from '../lib/ipc';
import type { ConfigSourceImportResult, ImportProgressEvent, ParseFailure } from '../types';
import { Modal } from './ui';

type StepStatus = 'idle' | 'active' | 'done';

interface Steps {
  fetch: StepStatus;
  parse: StepStatus;
  done: StepStatus;
}

interface ImportError {
  code: number;
  message: string;
  failures: ParseFailure[];
}

export interface ImportModalProps {
  onClose: () => void;
  onImported?: (result: ConfigSourceImportResult) => void;
  top?: boolean;
  initialTab?: 'url' | 'local';
}

export function ImportModal({ onClose, onImported, top, initialTab = 'url' }: ImportModalProps) {
  const [tab, setTab] = useState<'url' | 'local'>(initialTab);
  const [location, setLocation] = useState('');
  const [name, setName] = useState('');
  const [tlsAck, setTlsAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [steps, setSteps] = useState<Steps>({ fetch: 'idle', parse: 'idle', done: 'idle' });
  const [error, setError] = useState<ImportError | null>(null);
  const [result, setResult] = useState<ConfigSourceImportResult | null>(null);
  const requestRef = useRef<string>('');

  // Listen for progress events belonging to the current import request.
  useEffect(() => {
    let disposed = false;
    let un: (() => void) | null = null;
    (async () => {
      const fn = await listenEvent<ImportProgressEvent>('config:import-progress', (p) => {
        if (disposed) return;
        if (!p || p.request_id !== requestRef.current) return;
        if (p.phase === 'fetch') setSteps({ fetch: 'active', parse: 'idle', done: 'idle' });
        else if (p.phase === 'parse') setSteps({ fetch: 'done', parse: 'active', done: 'idle' });
        else if (p.phase === 'done') setSteps({ fetch: 'done', parse: 'done', done: 'done' });
      });
      if (disposed) fn();
      else un = fn;
    })();
    return () => {
      disposed = true;
      un?.();
    };
  }, []);

  const pickFile = async () => {
    if (!isTauri) {
      setLocation('C:\\Users\\Preview\\Documents\\sleetv-config.json');
      return;
    }
    try {
      const picked = await openDialog({
        multiple: false,
        directory: false,
        title: '选择配置文件',
        filters: [{ name: 'JSON 配置', extensions: ['json'] }],
      });
      if (typeof picked === 'string' && picked) setLocation(picked);
    } catch {
      /* user cancelled or dialog unavailable */
    }
  };

  const runImport = async () => {
    const loc = location.trim();
    if (!loc || busy) return;
    const rid = `imp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    requestRef.current = rid;
    setBusy(true);
    setError(null);
    setResult(null);
    setSteps({ fetch: 'active', parse: 'idle', done: 'idle' });
    try {
      const res = await call<ConfigSourceImportResult>('config_source_import', {
        sourceType: tab,
        location: loc,
        name: name.trim() || undefined,
        tlsRiskAcknowledged: tab === 'url' && tlsAck ? true : undefined,
        requestId: rid,
      });
      setSteps({ fetch: 'done', parse: 'done', done: 'done' });
      setResult(res);
      onImported?.(res);
    } catch (e) {
      setSteps((s) => ({
        fetch: s.fetch === 'active' ? 'done' : s.fetch,
        parse: s.parse === 'active' ? 'done' : s.parse,
        done: 'idle',
      }));
      const meta = e instanceof SleetError ? (e.meta as { failures?: ParseFailure[] } | undefined) : undefined;
      const failures = Array.isArray(meta?.failures) ? meta.failures : [];
      setError({ code: errorCode(e), message: errorMessage(e), failures });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setError(null);
    setResult(null);
    setSteps({ fetch: 'idle', parse: 'idle', done: 'idle' });
    setTlsAck(false);
  };

  const switchTab = (next: 'url' | 'local') => {
    if (busy) return;
    setTab(next);
    setError(null);
  };

  const tlsRequired = error?.code === 1009;
  const duplicateName = error?.code === 1005;

  const renderStep = (label: string, status: StepStatus, idx: number) => (
    <div className={`progress-step${status === 'active' ? ' active' : status === 'done' ? ' done' : ''}`}>
      <span className="step-idx">{status === 'done' ? <Check size={12} /> : idx}</span>
      <span>{label}</span>
      {status === 'active' && <span className="dot-pulse" />}
    </div>
  );

  let footer;
  if (result) {
    footer = (
      <>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            reset();
            setLocation('');
            setName('');
          }}
        >
          继续导入
        </button>
        <button type="button" className="btn btn-primary" data-autofocus onClick={onClose}>
          完成
        </button>
      </>
    );
  } else if (busy) {
    footer = (
      <button type="button" className="btn btn-soft" disabled>
        正在导入…
      </button>
    );
  } else {
    footer = (
      <>
        <button type="button" className="btn btn-soft" onClick={onClose}>
          取消
        </button>
        <button
          type="button"
          className="btn btn-primary"
          data-autofocus
          disabled={!location.trim()}
          onClick={() => {
            void runImport();
          }}
        >
          {error ? '重试导入' : '导入'}
        </button>
      </>
    );
  }

  return (
    <Modal
      title="导入配置源"
      top={top}
      icon={
        <div className="state-icon accent" style={{ width: 36, height: 36, borderRadius: 11, marginBottom: 0 }}>
          <Database size={18} />
        </div>
      }
      onClose={() => {
        if (!busy) onClose();
      }}
      closable={!busy}
      footer={footer}
    >
      <div className="import-body">
        {!result && (
          <>
            <div className="segmented" role="tablist" aria-label="导入方式">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'url'}
                className={tab === 'url' ? 'is-active' : ''}
                data-focusable
                data-autofocus
                onClick={() => switchTab('url')}
              >
                <Globe size={14} style={{ display: 'inline', verticalAlign: -2, marginRight: 5 }} />
                网络地址
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'local'}
                className={tab === 'local' ? 'is-active' : ''}
                data-focusable
                onClick={() => switchTab('local')}
              >
                <FileJson size={14} style={{ display: 'inline', verticalAlign: -2, marginRight: 5 }} />
                本地文件
              </button>
            </div>

            {tab === 'url' ? (
              <div className="field">
                <label className="field-label" htmlFor="import-url">
                  配置地址（JSON）
                </label>
                <input
                  id="import-url"
                  className="input"
                  placeholder="https://example.com/config.json"
                  value={location}
                  spellCheck={false}
                  disabled={busy}
                  onChange={(e) => setLocation(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void runImport();
                    }
                  }}
                />
                <span className="field-hint">
                  仅支持常见 JSON 配置格式（站点列表 + 直播源）。应用不会执行配置中的任何脚本或代码。
                </span>
              </div>
            ) : (
              <div className="field">
                <label className="field-label" htmlFor="import-path">
                  本地配置文件路径
                </label>
                <div className="row">
                  <input
                    id="import-path"
                    className="input grow"
                    placeholder="C:\Users\你\Documents\config.json"
                    value={location}
                    spellCheck={false}
                    disabled={busy}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                  <button type="button" className="btn btn-soft" data-focusable disabled={busy} onClick={pickFile}>
                    <FolderOpen size={16} />
                    浏览…
                  </button>
                </div>
                <div className="drop-zone">
                  <b>选择本地的 JSON 配置文件</b>
                  <span>文件只会被读取解析，不会被修改或上传。</span>
                </div>
              </div>
            )}

            <div className="field">
              <label className="field-label" htmlFor="import-name">
                显示名称（可选）
              </label>
              <input
                id="import-name"
                className="input"
                placeholder="留空则自动使用文件名或站点名"
                value={name}
                disabled={busy}
                maxLength={60}
                onChange={(e) => setName(e.target.value)}
              />
              {duplicateName && <span className="field-error">已存在同名配置源，请换一个名称后重试。</span>}
            </div>
          </>
        )}

        {busy && (
          <div className="progress-box">
            {renderStep('拉取配置内容', steps.fetch, 1)}
            {renderStep('解析站点与直播源', steps.parse, 2)}
            {renderStep('写入本地数据库', steps.done, 3)}
          </div>
        )}

        {error && !busy && (
          <>
            <div className="error-box">
              <b>导入失败：</b>
              {error.message}
            </div>
            {tlsRequired && (
              <>
                <div className="warn-box">
                  该地址的 HTTPS 证书校验未通过（可能是自签名或已过期）。开启 TLS 风险确认后，将<strong>仅对此配置源</strong>放宽证书校验。应用不提供全局 TLS 开关。
                </div>
                <button
                  type="button"
                  className={`ob-check${tlsAck ? ' on' : ''}`}
                  data-focusable
                  aria-pressed={tlsAck}
                  onClick={() => setTlsAck((v) => !v)}
                >
                  <span className={`checkbox${tlsAck ? ' on' : ''}`}>
                    <Check size={14} strokeWidth={3} />
                  </span>
                  <span>我已知晓风险，仅对该配置源放行不安全 TLS（tls_risk_acknowledged）</span>
                </button>
              </>
            )}
            {error.failures.length > 0 && (
              <div className="fail-list">
                {error.failures.map((f, i) => (
                  <span key={i}>
                    {f.name || f.key || `#${f.index + 1}`}：{f.message}
                  </span>
                ))}
              </div>
            )}
          </>
        )}

        {result && (
          <>
            <div className="warn-box" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Check size={16} />
              <span>
                已导入「{result.config_source.name}」：{result.site_count} 个站点
                {result.unavailable_site_count > 0 ? `（${result.unavailable_site_count} 个暂不可用）` : ''}
                {result.live_count > 0 ? `，${result.live_count} 个直播源` : ''}。
              </span>
            </div>
            {result.failures.length > 0 && (
              <>
                <div className="row" style={{ gap: 6, color: 'var(--warning)', fontSize: 13 }}>
                  <TriangleAlert size={15} />
                  <span>{result.failures.length} 个站点解析失败（已跳过）</span>
                </div>
                <div className="fail-list">
                  {result.failures.map((f, i) => (
                    <span key={i}>
                      {f.name || f.key || `#${f.index + 1}`}：{f.field ? `${f.field} · ` : ''}
                      {f.message}
                    </span>
                  ))}
                </div>
              </>
            )}
            <div className="field-hint row" style={{ gap: 6 }}>
              <RefreshCw size={13} />
              <span>导入完成后可在「配置源」中刷新、启停站点或查看原始 JSON。</span>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
