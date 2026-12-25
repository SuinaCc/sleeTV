import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppWindow,
  Check,
  ChevronRight,
  ExternalLink,
  MonitorPlay,
  RefreshCw,
  Settings,
  TriangleAlert,
} from 'lucide-react';
import { call, errorCode, errorMessage } from '../lib/ipc';
import { episodeDisplayName } from '../lib/episode';
import { formatTime } from '../lib/format';
import { useStore } from '../store';
import type { ExternalLaunchResult, ExternalPlayerProfile, MediaItem, PlayResolveResult } from '../types';
import { LoadingBlock, Modal, StateView } from './ui';

export interface ExternalLaunchProps {
  item: MediaItem;
  lineIndex: number;
  episodeIndex: number;
  episodeName?: string;
  positionSec?: number;
  /** Pre-resolved playback from the built-in player (reuses its proxy session). */
  preResolved?: PlayResolveResult | null;
  /** Called right after the external player launched successfully. */
  onLaunched?: () => void;
  /** Called when the user explicitly chooses to use the built-in player instead. */
  onUseBuiltIn: () => void;
  onClose: () => void;
  /** Render above the full-screen player (z-index 260). */
  top?: boolean;
}

interface LaunchError {
  code: number;
  message: string;
}

export function ExternalLaunch({
  item,
  lineIndex,
  episodeIndex,
  episodeName,
  positionSec = 0,
  preResolved,
  onLaunched,
  onUseBuiltIn,
  onClose,
  top,
}: ExternalLaunchProps) {
  const { navigate, toast, track } = useStore();
  const [profiles, setProfiles] = useState<ExternalPlayerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState<LaunchError | null>(null);

  const resolvedRef = useRef<PlayResolveResult | null>(null);
  const ownedSessionRef = useRef<string | null>(null);
  const launchedRef = useRef(false);
  const pickedRef = useRef<number | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await call<ExternalPlayerProfile[]>('external_player_list_profiles');
      const usable = (list ?? []).filter((p) => p.enabled);
      usable.sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
      setProfiles(usable);
      const preferred =
        usable.find((p) => p.detected && p.id === pickedRef.current) ??
        usable.find((p) => p.id === pickedRef.current) ??
        usable.find((p) => p.detected) ??
        usable[0];
      setSelectedId(preferred ? preferred.id : null);
      pickedRef.current = preferred ? preferred.id : null;
    } catch (e) {
      setLoadError(errorMessage(e));
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (preResolved && (preResolved.proxy_url || /^https?:\/\//i.test(preResolved.url))) resolvedRef.current = preResolved;
    void loadProfiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Release a proxy session that we opened but never handed to an external player.
  useEffect(() => {
    return () => {
      const sid = ownedSessionRef.current;
      if (sid && !launchedRef.current) {
        call('proxy_session_close', { sessionId: sid }).catch(() => {});
      }
    };
  }, []);

  const releaseOwnedSession = () => {
    const sid = ownedSessionRef.current;
    ownedSessionRef.current = null;
    if (sid && !launchedRef.current) {
      call('proxy_session_close', { sessionId: sid }).catch(() => {});
    }
  };

  const launch = async (profileOverride?: ExternalPlayerProfile) => {
    if (launching) return;
    const profile = profileOverride ?? profiles.find((p) => p.id === selectedId) ?? null;
    if (!profile) {
      setError({ code: 5001, message: '请先选择一个外部播放器。' });
      return;
    }
    pickedRef.current = profile.id;
    setLaunching(true);
    setError(null);
    try {
      let resolved = resolvedRef.current;
      if (!resolved) {
        const r = await call<PlayResolveResult>('play_resolve', {
          siteId: item.site_id,
          itemKey: item.key,
          lineIndex,
          episodeIndex,
          requestId: `ext-play-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          priority: 0,
        });
        resolved = r;
        resolvedRef.current = resolved;
        if (resolved.session_id) ownedSessionRef.current = resolved.session_id;
      }
      if (!resolved.proxy_url && !/^https?:\/\//i.test(resolved.url)) {
        releaseOwnedSession();
        resolvedRef.current = null;
        setError({ code: 3002, message: '当前线路的播放地址格式暂不支持外部播放，可以改用内置播放器。' });
        return;
      }
      const result = await call<ExternalLaunchResult>('external_player_launch', {
        url: resolved.url,
        proxyUrl: resolved.proxy_url ?? undefined,
        profileId: profile.id,
        title: item.title,
        positionSec: positionSec > 0 ? positionSec : undefined,
      });
      launchedRef.current = true;
      ownedSessionRef.current = null;
      track('external_play_request', { kind: resolved.kind });
      toast(`已用「${result.profile_name || profile.name}」打开外部播放器`, 'success');
      onLaunched?.();
      onClose();
    } catch (e) {
      setError({ code: errorCode(e), message: errorMessage(e) });
    } finally {
      setLaunching(false);
    }
  };

  const useBuiltIn = () => {
    releaseOwnedSession();
    resolvedRef.current = null;
    onUseBuiltIn();
  };

  const close = () => {
    if (launching) return;
    onClose();
  };
  // Note: unmount cleanup releases any unlaunched owned session.

  const selected = profiles.find((p) => p.id === selectedId) ?? null;

  let footer = null;
  if (!error && !loading && !loadError && profiles.length > 0) {
    footer = (
      <>
        <button type="button" className="btn btn-soft" data-focusable onClick={close}>
          取消
        </button>
        <button
          type="button"
          className="btn btn-primary"
          data-focusable
          data-autofocus
          disabled={!selected || launching}
          onClick={() => void launch()}
        >
          {launching ? (
            <>
              <span className="spinner sm" />
              正在启动…
            </>
          ) : (
            <>
              <ExternalLink size={16} />
              {error ? '重试启动' : '用所选播放器播放'}
            </>
          )}
        </button>
      </>
    );
  }

  return (
    <Modal
      title="外部播放"
      top={top}
      closable={!launching}
      onClose={close}
      icon={
        <div className="state-icon accent" style={{ width: 36, height: 36, borderRadius: 11, marginBottom: 0 }}>
          <AppWindow size={18} />
        </div>
      }
      footer={footer}
    >
      <div className="import-body">
        {loading ? (
          <LoadingBlock label="正在查找可用的外部播放器…" />
        ) : loadError ? (
          <>
            <div className="error-box">{loadError}</div>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-soft" data-focusable onClick={() => void loadProfiles()}>
                <RefreshCw size={15} />
                重试
              </button>
            </div>
          </>
        ) : profiles.length === 0 ? (
          <StateView
            kind="external-missing"
            compact
            title="未检测到可用的外部播放器"
            description="请先到「设置 → 外部播放器」中检测或添加一个播放器（如 PotPlayer、VLC、MPV）。"
            actions={
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-focusable
                  data-autofocus
                  onClick={() => {
                    onClose();
                    navigate({ name: 'settings' });
                  }}
                >
                  <Settings size={15} />
                  去设置
                </button>
                <button type="button" className="btn btn-soft" data-focusable onClick={useBuiltIn}>
                  <MonitorPlay size={15} />
                  使用内置播放
                </button>
              </>
            }
          />
        ) : error ? (
          <>
            <StateView
              kind={error.code === 5001 || error.code === 5002 || error.code === 5003 ? 'external-missing' : 'error'}
              compact
              title="外部播放启动失败"
              description={
                <>
                  {error.message}
                  {error.code === 5001 || error.code === 5002 || error.code === 5003 ? (
                    <span style={{ display: 'block', marginTop: 6 }}>
                      可以到「设置 → 外部播放器」检查程序路径与参数模板，然后重试。
                    </span>
                  ) : null}
                </>
              }
            />
            <div className="row" style={{ justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                data-focusable
                data-autofocus
                disabled={launching}
                onClick={() => void launch()}
              >
                <RefreshCw size={15} />
                {launching ? '正在重试…' : '重试'}
              </button>
              <button type="button" className="btn btn-soft" data-focusable onClick={useBuiltIn}>
                <MonitorPlay size={15} />
                改用内置播放
              </button>
              <button type="button" className="btn btn-ghost" data-focusable onClick={close}>
                返回
              </button>
              {(error.code === 5001 || error.code === 5002 || error.code === 5003) && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  data-focusable
                  onClick={() => {
                    onClose();
                    navigate({ name: 'settings' });
                  }}
                >
                  <Settings size={15} />
                  播放器设置
                </button>
              )}
            </div>
            <div className="field-hint">应用不会自动切换为内置播放，请自行选择下一步操作。</div>
          </>
        ) : (
          <>
            <div className="search-tip">
              即将播放 <b>{item.title}</b>
              {episodeName ? ` · ${episodeDisplayName(episodeName, episodeIndex)}` : ''}
              {positionSec > 0 ? `，从 ${formatTime(positionSec)} 继续` : ''}。播放地址会通过本地代理转发给外部播放器。
            </div>
            <div className="ext-options" role="listbox" aria-label="外部播放器">
              {profiles.map((p) => {
                const active = p.id === selectedId;
                const pathText = (p.detected || p.is_builtin ? p.resolved_path : p.executable_path) || p.resolved_path || p.executable_path;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className="ext-option"
                    data-focusable
                    style={active ? { borderColor: 'var(--accent)' } : undefined}
                    onClick={() => setSelectedId(p.id)}
                    onDoubleClick={() => {
                      setSelectedId(p.id);
                      void launch(p);
                    }}
                  >
                    <span className="ext-option-icon">
                      {p.is_builtin ? <MonitorPlay size={18} /> : <AppWindow size={18} />}
                    </span>
                    <span className="ext-option-main">
                      <b>
                        {p.name}
                        {!p.detected && !p.is_builtin ? (
                          <span className="chip" style={{ marginLeft: 6, fontSize: 11 }}>
                            <TriangleAlert size={11} /> 未检测到
                          </span>
                        ) : null}
                      </b>
                      <small title={pathText}>{pathText || '未设置路径'}</small>
                    </span>
                    {active ? <Check size={18} className="go" /> : <ChevronRight size={18} className="go" />}
                  </button>
                );
              })}
            </div>
            <div className="field-hint">如外部播放器启动失败，应用不会自动切换播放方式，会由你决定重试、改用内置播放或返回。</div>
          </>
        )}
      </div>
    </Modal>
  );
}
