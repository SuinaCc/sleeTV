import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  KeyRound,
  LogOut,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import qrcode from 'qrcode-generator';
import { LoadingBlock, Modal, Spinner, StateView } from '../components/ui';
import { call, errorMessage } from '../lib/ipc';
import { formatDateTime } from '../lib/format';
import { useStore } from '../store';
import type { PanProviderStatus, PanQrPhase, PanQrPoll, PanQrStart } from '../types';

interface QrState {
  provider: PanProviderStatus;
  start: PanQrStart;
  phase: PanQrPhase;
  message: string;
}

const PHASES: PanQrPhase[] = ['waiting', 'scanned', 'expired', 'error', 'confirmed'];

function normalizePhase(raw: string): PanQrPhase {
  return (PHASES as string[]).includes(raw) ? (raw as PanQrPhase) : 'waiting';
}

/** Render a QR code from text into a scalable SVG string (Quark / UC / Ali). */
function buildQrSvg(content: string): string {
  if (!content) return '';
  try {
    const gen = qrcode(0, 'M');
    gen.addData(content);
    gen.make();
    return gen.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
  } catch {
    return '';
  }
}

function cookieHint(provider: string): { label: string; placeholder: string; help: string } {
  switch (provider) {
    case 'ali':
      return {
        label: 'Refresh Token',
        placeholder: '粘贴 32 位 refresh_token',
        help: '阿里云盘扫码登录失败时的备用方式：填写 32 位 refresh_token 即可。',
      };
    case 'baidu':
      return {
        label: 'Cookie',
        placeholder: 'BDUSS=...; STOKEN=...',
        help: '在浏览器登录 pan.baidu.com 后，从开发者工具复制请求头里的完整 Cookie，至少需要包含 BDUSS。',
      };
    case 'uc':
      return {
        label: 'Cookie',
        placeholder: '__pus=...; __puus=...; __uid=...',
        help: '在浏览器登录 drive.uc.cn 后，从开发者工具复制请求头里的完整 Cookie，需要包含 __pus、__puus、__uid。',
      };
    default:
      return {
        label: 'Cookie',
        placeholder: '__pus=...; __puus=...; __uid=...',
        help: '在浏览器登录 pan.quark.cn 后，从开发者工具复制请求头里的完整 Cookie，需要包含 __pus、__puus、__uid。',
      };
  }
}

// ---------------------------------------------------------------------------
// Manual cookie modal (fallback when QR login is unavailable)
// ---------------------------------------------------------------------------

function CookieModal({
  provider,
  onClose,
  onSaved,
}: {
  provider: PanProviderStatus;
  onClose: () => void;
  onSaved: (list: PanProviderStatus[], message: string) => void;
}) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const meta = cookieHint(provider.provider);

  const save = async () => {
    if (busy) return;
    const raw = value.trim();
    if (!raw) {
      setError('请粘贴 Cookie 或 Token');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const list = await call<PanProviderStatus[]>('pan_save_cookie', {
        provider: provider.provider,
        cookie: raw,
      });
      onSaved(list, `${provider.name}凭据已保存`);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      size="narrow"
      title={`手动填写${provider.name}凭据`}
      icon={
        <div className="state-icon accent" style={{ width: 36, height: 36, borderRadius: 11, marginBottom: 0 }}>
          <KeyRound size={18} />
        </div>
      }
      onClose={onClose}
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
            disabled={busy}
            onClick={() => void save()}
          >
            {busy ? <span className="spinner sm" /> : null}
            保存
          </button>
        </>
      }
    >
      <div className="import-body">
        <div className="field">
          <label className="field-label" htmlFor="pan-cookie-input">
            {meta.label}
          </label>
          <textarea
            id="pan-cookie-input"
            className="textarea"
            rows={4}
            spellCheck={false}
            autoComplete="off"
            placeholder={meta.placeholder}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <div className="field-hint">{meta.help}</div>
        </div>
        {error && <div className="error-box">{error}</div>}
        <div className="field-hint">凭据仅保存在本机数据库，不会上传到任何服务器。</div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Pan login page
// ---------------------------------------------------------------------------

export function Pan() {
  const { toast, confirm } = useStore();
  const [providers, setProviders] = useState<PanProviderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [qr, setQr] = useState<QrState | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [cookieFor, setCookieFor] = useState<PanProviderStatus | null>(null);

  const aliveRef = useRef(true);
  const qrRef = useRef<QrState | null>(null);
  const startingRef = useRef<string | null>(null);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  useEffect(() => {
    qrRef.current = qr;
  }, [qr]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await call<PanProviderStatus[]>('pan_provider_list');
      if (!aliveRef.current) return;
      setProviders(list);
      setLoadError(null);
    } catch (e) {
      if (!aliveRef.current) return;
      setLoadError(errorMessage(e));
    } finally {
      if (aliveRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const startQr = useCallback(
    async (p: PanProviderStatus) => {
      if (startingRef.current) return;
      const prev = qrRef.current;
      if (prev && prev.phase !== 'confirmed') {
        call('pan_qr_cancel', { sessionId: prev.start.session_id }).catch(() => {});
      }
      startingRef.current = p.provider;
      setStarting(p.provider);
      try {
        const start = await call<PanQrStart>('pan_qr_start', { provider: p.provider });
        if (!aliveRef.current) {
          call('pan_qr_cancel', { sessionId: start.session_id }).catch(() => {});
          return;
        }
        setQr({ provider: p, start, phase: 'waiting', message: start.message });
      } catch (e) {
        toast(errorMessage(e), 'error');
      } finally {
        startingRef.current = null;
        if (aliveRef.current) setStarting(null);
      }
    },
    [toast],
  );

  const closeQr = useCallback(() => {
    const cur = qrRef.current;
    if (cur && cur.phase !== 'confirmed') {
      call('pan_qr_cancel', { sessionId: cur.start.session_id }).catch(() => {});
    }
    qrRef.current = null;
    setQr(null);
  }, []);

  // Poll the QR session while the dialog is open.
  const sessionId = qr?.start.session_id ?? '';
  const active = qr !== null && (qr.phase === 'waiting' || qr.phase === 'scanned');
  const pollMs = qr?.provider.provider === 'baidu' ? 700 : 1500;

  useEffect(() => {
    if (!sessionId || !active) return;
    let cancelled = false;
    let busy = false;
    const tick = async () => {
      if (cancelled || busy) return;
      busy = true;
      try {
        const res = await call<PanQrPoll>('pan_qr_poll', { sessionId });
        if (cancelled) return;
        if (Array.isArray(res.providers) && res.providers.length > 0) {
          setProviders(res.providers);
        }
        const phase = normalizePhase(res.state);
        setQr((cur) => {
          if (!cur || cur.start.session_id !== sessionId || cur.phase === 'confirmed') return cur;
          return { ...cur, phase, message: res.message || cur.message };
        });
        if (phase === 'confirmed') {
          toast(res.message || '登录成功', 'success');
        }
      } catch (e) {
        if (cancelled) return;
        setQr((cur) => {
          if (!cur || cur.start.session_id !== sessionId || cur.phase === 'confirmed') return cur;
          return { ...cur, phase: 'error', message: errorMessage(e) };
        });
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(() => void tick(), pollMs);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [sessionId, active, pollMs, toast]);

  const logout = async (p: PanProviderStatus) => {
    const ok = await confirm({
      title: `退出${p.name}`,
      message: `退出后会清除本机保存的${p.name}凭据，依赖该网盘的线路将无法播放，确定退出吗？`,
      confirmText: '退出登录',
      danger: true,
    });
    if (!ok) return;
    try {
      const list = await call<PanProviderStatus[]>('pan_logout', { provider: p.provider });
      if (!aliveRef.current) return;
      setProviders(list);
      toast(`已退出${p.name}`, 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const qrSvg = useMemo(() => {
    if (!qr || qr.start.qr_image) return '';
    return buildQrSvg(qr.start.qr_content);
  }, [qr]);

  const loggedCount = providers.filter((p) => p.logged_in).length;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">网盘登录</h1>
          <div className="page-sub">
            扫码登录夸克 / UC / 阿里云盘 / 百度网盘，用于播放需要网盘凭证的站点（如玩偶哥哥） · 凭据仅保存在本机
          </div>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-soft" data-focusable disabled={loading} onClick={() => void load()}>
            {loading ? <span className="spinner sm" /> : <RefreshCw size={16} />}
            刷新状态
          </button>
        </div>
      </div>

      {loading && providers.length === 0 ? (
        <LoadingBlock label="正在读取网盘登录状态…" />
      ) : loadError && providers.length === 0 ? (
        <StateView
          kind="error"
          title="读取网盘登录状态失败"
          description={loadError}
          actions={
            <button type="button" className="btn btn-primary" data-focusable onClick={() => void load()}>
              重试
            </button>
          }
        />
      ) : (
        <div className="pan-layout">
          <div className="pan-grid">
            {providers.map((p) => {
              const isStarting = starting === p.provider;
              return (
                <section key={p.provider} className={`pan-card${p.logged_in ? ' is-on' : ''}`}>
                  <div className="pan-card-head">
                    <div className={`pan-glyph pan-glyph-${p.provider}`} aria-hidden="true">
                      {p.name.slice(0, 1)}
                    </div>
                    <div className="pan-card-title">
                      <div className="pan-name">
                        {p.name}
                        {p.logged_in ? (
                          <span className="chip chip-accent">
                            <CheckCircle2 size={12} />
                            已登录
                          </span>
                        ) : (
                          <span className="chip">未登录</span>
                        )}
                      </div>
                      <div className="pan-sub">
                        {p.logged_in
                          ? `凭据已保存${p.updated_at ? ` · ${formatDateTime(p.updated_at)}` : ''}`
                          : `使用${p.app_name}扫码登录`}
                      </div>
                    </div>
                  </div>
                  <div className="pan-hint">{p.hint}</div>
                  <div className="pan-actions">
                    <button
                      type="button"
                      className={`btn ${p.logged_in ? 'btn-soft' : 'btn-primary'} btn-sm`}
                      data-focusable
                      disabled={starting !== null}
                      onClick={() => void startQr(p)}
                    >
                      {isStarting ? <span className="spinner sm" /> : <QrCode size={15} />}
                      {p.logged_in ? '重新扫码' : '扫码登录'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      data-focusable
                      onClick={() => setCookieFor(p)}
                    >
                      <KeyRound size={15} />
                      手动填写
                    </button>
                    {p.logged_in && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm pan-logout"
                        data-focusable
                        onClick={() => void logout(p)}
                      >
                        <LogOut size={15} />
                        退出
                      </button>
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          <div className="pan-note">
            <div className="pan-note-title">
              <ShieldCheck size={16} />
              使用说明
            </div>
            <ul className="pan-note-list">
              <li>播放提示“未扫码登录无法观看”的站点（如玩偶哥哥的夸克 / UC / 百度线路），登录对应网盘后即可播放。</li>
              <li>点击「扫码登录」，用手机上的对应 App 扫描二维码并确认；登录成功后凭据自动保存并立即注入播放线路。</li>
              <li>登录状态：当前已登录 {loggedCount} / {providers.length} 个网盘。退出登录会同时清除缓存并重置线路。</li>
              <li>扫码不可用时，可点「手动填写」粘贴浏览器 Cookie 或阿里云盘 refresh_token。</li>
              <li>所有凭据仅保存在本机数据库，仅通过本机回环地址提供给内置播放解析使用，不会上传到任何服务器。</li>
            </ul>
          </div>
        </div>
      )}

      {qr && (
        <Modal
          size="narrow"
          title={`${qr.provider.name}扫码登录`}
          icon={
            <div className="state-icon accent" style={{ width: 36, height: 36, borderRadius: 11, marginBottom: 0 }}>
              <QrCode size={18} />
            </div>
          }
          onClose={closeQr}
          footer={
            qr.phase === 'confirmed' ? (
              <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={closeQr}>
                完成
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-soft" data-focusable onClick={closeQr}>
                  关闭
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-focusable
                  disabled={starting !== null}
                  onClick={() => void startQr(qr.provider)}
                >
                  {starting === qr.provider.provider ? <span className="spinner sm" /> : <RefreshCw size={15} />}
                  刷新二维码
                </button>
              </>
            )
          }
        >
          {qr.phase === 'confirmed' ? (
            <div className="pan-qr-done">
              <div className="pan-qr-done-icon">
                <CheckCircle2 size={34} />
              </div>
              <div className="pan-qr-done-title">{qr.message || `${qr.provider.name}已登录`}</div>
              <div className="pan-qr-done-desc">
                凭据已保存在本机并同步到播放线路。现在可以回到需要网盘的站点（如玩偶哥哥）重新搜索并播放。
              </div>
            </div>
          ) : (
            <div className="pan-qr-body">
              <div className="pan-qr-box">
                {qr.start.qr_image ? (
                  <img className="pan-qr-img" src={qr.start.qr_image} alt={`${qr.provider.name}登录二维码`} />
                ) : qrSvg ? (
                  <div
                    className="pan-qr-svg"
                    role="img"
                    aria-label={`${qr.provider.name}登录二维码`}
                    // Geometry-only SVG generated locally from the QR payload (no external content).
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                ) : (
                  <div className="pan-qr-fallback">{qr.start.qr_content}</div>
                )}
                {qr.phase === 'expired' && (
                  <div className="pan-qr-mask">
                    <span>二维码已过期</span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      data-focusable
                      data-autofocus
                      disabled={starting !== null}
                      onClick={() => void startQr(qr.provider)}
                    >
                      {starting === qr.provider.provider ? <span className="spinner sm" /> : <RefreshCw size={14} />}
                      刷新二维码
                    </button>
                  </div>
                )}
              </div>
              <div
                className={`pan-qr-msg${qr.phase === 'scanned' ? ' is-scanned' : ''}${
                  qr.phase === 'error' ? ' is-error' : ''
                }`}
                role="status"
                aria-live="polite"
              >
                {qr.phase === 'waiting' && <Spinner small />}
                <span>{qr.phase === 'expired' ? '二维码已过期，请刷新后重新扫码' : qr.message}</span>
              </div>
              <ol className="pan-qr-steps">
                <li>
                  <Smartphone size={14} />
                  打开手机上的{qr.provider.app_name}
                </li>
                <li>使用「扫一扫」扫描上方二维码</li>
                <li>在手机上点击「确认登录」</li>
              </ol>
            </div>
          )}
        </Modal>
      )}

      {cookieFor && (
        <CookieModal
          provider={cookieFor}
          onClose={() => setCookieFor(null)}
          onSaved={(list, message) => {
            if (aliveRef.current) setProviders(list);
            setCookieFor(null);
            toast(message, 'success');
          }}
        />
      )}
    </div>
  );
}
