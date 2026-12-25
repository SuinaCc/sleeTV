import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppWindow,
  Activity,
  Download,
  FolderOpen,
  HardDrive,
  Info,
  Palette,
  Pencil,
  PlayCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SelectMenu } from '../components/SelectMenu';
import {
  CopyButton,
  LoadingBlock,
  Modal,
  Segmented,
  StateView,
  Switch,
} from '../components/ui';
import { call, errorCode, errorMessage, isTauri } from '../lib/ipc';
import { formatBytes, formatDateTime, timeAgo } from '../lib/format';
import {
  SKIP_MODES,
  SKIP_MODE_LABEL,
  SPEED_OPTIONS,
  formatRate,
  readPlayerPrefs,
  writePlayerPrefs,
  type PlayerPrefs,
} from '../lib/playback';
import { useStore } from '../store';
import type {
  Diagnostics,
  ExternalPlayerProfile,
  PosterPurgeResult,
  SpiderRuntimeStatus,
  TrustedTarget,
} from '../types';

const SCOPE_LABEL: Record<string, string> = {
  both: '站点接口 + 媒体播放',
  config_metadata: '仅站点接口',
  media_playback: '仅媒体播放',
};

function scopeLabel(scope: string): string {
  return SCOPE_LABEL[scope] ?? scope;
}

// ---------------------------------------------------------------------------
// External player profile modal
// ---------------------------------------------------------------------------

function ProfileModal({
  profile,
  onClose,
  onSaved,
}: {
  profile?: ExternalPlayerProfile;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useStore();
  const isNew = !profile;
  const isSystem = profile?.preset_key === 'system';
  const [name, setName] = useState(profile?.name ?? '');
  const [path, setPath] = useState(profile?.executable_path ?? '');
  const [template, setTemplate] = useState(profile?.args_template ?? '{url}');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const browse = async () => {
    if (!isTauri) {
      setPath('C:\\Program Files\\VideoLAN\\VLC\\vlc.exe');
      return;
    }
    try {
      const { open } = await import('@tauri-apps/plugin-dialog');
      const picked = await open({
        multiple: false,
        directory: false,
        title: '选择播放器可执行文件',
        filters: [{ name: '可执行文件', extensions: ['exe', 'bat', 'cmd', 'com'] }],
      });
      if (typeof picked === 'string' && picked) setPath(picked);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const save = async () => {
    if (busy) return;
    const n = name.trim();
    const p = path.trim();
    const t = template.trim();
    if (!n) {
      setError('请填写播放器名称');
      return;
    }
    if (Array.from(n).length > 60) {
      setError('播放器名称不能超过 60 个字符');
      return;
    }
    if (!t) {
      setError('参数模板不能为空，且必须包含 {url} 变量');
      return;
    }
    if (!t.includes('{url}')) {
      setError('参数模板必须包含 {url} 变量，例如 {url} 或 --fullscreen "{url}"');
      return;
    }
    if (isNew && !p) {
      setError('请填写播放器可执行文件路径');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const saved = await call<ExternalPlayerProfile>('external_player_upsert_profile', {
        profile: {
          id: profile?.id,
          name: n,
          executable_path: isSystem ? '' : p,
          args_template: t,
        },
      });
      if (!mountedRef.current) return;
      toast(`已保存外部播放器「${saved?.name || n}」`, 'success');
      onSaved();
      onClose();
    } catch (e) {
      if (mountedRef.current) {
        setError(
          errorCode(e) === 5001
            ? `${errorMessage(e)}。请确认路径指向真实存在的播放器程序（.exe）。`
            : errorMessage(e),
        );
      }
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  };

  return (
    <Modal
      title={isNew ? '添加外部播放器' : `编辑外部播放器 · ${profile?.name ?? ''}`}
      closable={!busy}
      onClose={() => {
        if (!busy) onClose();
      }}
      icon={
        <div className="state-icon accent" style={{ width: 36, height: 36, borderRadius: 11, marginBottom: 0 }}>
          <AppWindow size={18} />
        </div>
      }
      footer={
        <>
          <button type="button" className="btn btn-soft" data-focusable disabled={busy} onClick={onClose}>
            取消
          </button>
          <button type="button" className="btn btn-primary" data-focusable disabled={busy} onClick={() => void save()}>
            {busy ? (
              <>
                <span className="spinner sm" />
                正在保存…
              </>
            ) : (
              '保存'
            )}
          </button>
        </>
      }
    >
      <div className="import-body">
        <div className="field">
          <label className="field-label" htmlFor="profile-name">
            播放器名称
          </label>
          <input
            id="profile-name"
            className="input"
            data-focusable
            data-autofocus
            value={name}
            maxLength={60}
            disabled={busy}
            placeholder="例如 PotPlayer、VLC、mpv"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void save();
              }
            }}
          />
        </div>

        {isSystem ? (
          <div className="field">
            <label className="field-label">可执行文件路径</label>
            <div className="field-hint" style={{ marginTop: 0 }}>
              系统默认播放器无需填写路径：应用会把播放地址交给 Windows 默认关联程序打开。
            </div>
          </div>
        ) : (
          <div className="field">
            <label className="field-label" htmlFor="profile-path">
              可执行文件路径{profile?.is_builtin ? '（留空则自动检测预设路径）' : ''}
            </label>
            <div className="row" style={{ gap: 8 }}>
              <input
                id="profile-path"
                className="input"
                data-focusable
                value={path}
                spellCheck={false}
                disabled={busy}
                placeholder="C:\Program Files\DAUM\PotPlayer\PotPlayerMini64.exe"
                style={{ flex: 1, minWidth: 0 }}
                onChange={(e) => setPath(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void save();
                  }
                }}
              />
              <button type="button" className="btn btn-soft" data-focusable disabled={busy} onClick={() => void browse()}>
                <FolderOpen size={15} />
                浏览…
              </button>
            </div>
            {profile?.resolved_path ? (
              <div className="field-hint" style={{ wordBreak: 'break-all' }}>
                当前检测到的路径：{profile.resolved_path}
              </div>
            ) : null}
          </div>
        )}

        <div className="field">
          <label className="field-label" htmlFor="profile-template">
            参数模板
          </label>
          <input
            id="profile-template"
            className="input"
            data-focusable
            value={template}
            spellCheck={false}
            disabled={busy || isSystem}
            placeholder={'{url}'}
            onChange={(e) => setTemplate(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void save();
              }
            }}
          />
          <div className="field-hint">
            变量：<code>{'{url}'}</code>（必填，播放地址）与 <code>{'{title}'}</code>（可选，影片标题）。支持用双引号包裹带空格的参数，例如{' '}
            <code>--fullscreen "{'{url}'}"</code>。
          </div>
        </div>

        {error && <div className="error-box">{error}</div>}
        <div className="field-hint">
          路径必须指向本机真实存在的可执行文件。外部播放器启动失败时，应用不会自动回退到内置播放，会由你决定重试或改用内置播放。
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Telemetry modal
// ---------------------------------------------------------------------------

function TelemetryModal({ csv, onClose }: { csv: string; onClose: () => void }) {
  const lines = csv ? csv.split('\n').filter((l) => l.length > 0).length - 1 : 0;
  return (
    <Modal
      size="wide"
      title="遥测数据（CSV）"
      closable
      onClose={onClose}
      icon={
        <div className="state-icon accent" style={{ width: 36, height: 36, borderRadius: 11, marginBottom: 0 }}>
          <Activity size={18} />
        </div>
      }
      footer={
        <>
          <CopyButton text={csv} label="复制全部 CSV" />
          <button type="button" className="btn btn-primary" data-focusable data-autofocus onClick={onClose}>
            关闭
          </button>
        </>
      }
    >
      <div className="import-body">
        <div className="field-hint" style={{ marginTop: 0 }}>
          共 {Math.max(0, lines)} 条事件记录。仅包含事件名、时间、来源/站点哈希与匿名参数，<strong>不包含</strong>影片标题、URL、搜索关键词等明文信息；所有数据仅保存在本机，不会上传。
        </div>
        <pre className="raw-json" tabIndex={0} data-focusable>
          {csv || '（暂无遥测记录）'}
        </pre>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Settings page
// ---------------------------------------------------------------------------

export function Settings() {
  const { settings, setSetting, compliance, toast, confirm, track } = useStore();

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ----- playback defaults (local player preferences) -----
  const [playerPrefs, setPlayerPrefs] = useState<PlayerPrefs>(() => readPlayerPrefs());
  const updatePlayerPrefs = (patch: Partial<PlayerPrefs>, message: string) => {
    const next = writePlayerPrefs(patch);
    setPlayerPrefs(next);
    toast(message, 'success');
  };

  // ----- default UA -----
  const [ua, setUa] = useState(settings.default_ua || '');
  const [uaError, setUaError] = useState<string | null>(null);
  const [uaBusy, setUaBusy] = useState(false);
  useEffect(() => {
    setUa(settings.default_ua || '');
    setUaError(null);
  }, [settings.default_ua]);
  const uaDirty = ua.trim() !== (settings.default_ua || '').trim();
  const saveUa = async () => {
    if (!uaDirty || uaBusy) return;
    const v = ua.trim();
    if (Array.from(v).length > 512 || /[\u0000-\u001f\u007f]/.test(v)) {
      setUaError('User-Agent 不能超过 512 个字符，也不能包含控制字符。');
      return;
    }
    setUaError(null);
    setUaBusy(true);
    try {
      await setSetting('default_ua', v);
    } finally {
      if (mountedRef.current) setUaBusy(false);
    }
  };

  // ----- external players -----
  const [profiles, setProfiles] = useState<ExternalPlayerProfile[]>([]);
  const [profilesLoading, setProfilesLoading] = useState(true);
  const [profilesError, setProfilesError] = useState<string | null>(null);
  const [profileModal, setProfileModal] = useState<{ profile?: ExternalPlayerProfile } | null>(null);

  const loadProfiles = useCallback(async () => {
    setProfilesLoading(true);
    setProfilesError(null);
    try {
      const list = await call<ExternalPlayerProfile[]>('external_player_list_profiles');
      if (mountedRef.current) setProfiles(list ?? []);
    } catch (e) {
      if (mountedRef.current) {
        setProfilesError(errorMessage(e));
        setProfiles([]);
      }
    } finally {
      if (mountedRef.current) setProfilesLoading(false);
    }
  }, []);

  const deleteProfile = async (p: ExternalPlayerProfile) => {
    const ok = await confirm({
      title: '删除外部播放器配置',
      message: `将删除外部播放器配置「${p.name}」。这只会移除应用内的配置，不会卸载播放器程序本身。`,
      confirmText: '删除配置',
      cancelText: '取消',
      danger: true,
    });
    if (!ok) return;
    try {
      await call('external_player_delete_profile', { id: p.id });
      toast(`已删除播放器配置「${p.name}」`, 'info');
      await loadProfiles();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  // ----- diagnostics -----
  const [diag, setDiag] = useState<Diagnostics | null>(null);
  const [diagError, setDiagError] = useState<string | null>(null);
  const [diagLoading, setDiagLoading] = useState(true);
  const loadDiag = useCallback(async () => {
    setDiagLoading(true);
    setDiagError(null);
    try {
      const d = await call<Diagnostics>('system_diagnostics');
      if (mountedRef.current) setDiag(d);
    } catch (e) {
      if (mountedRef.current) setDiagError(errorMessage(e));
    } finally {
      if (mountedRef.current) setDiagLoading(false);
    }
  }, []);

  // ----- Guard Spider Runtime (built-in JVM sidecar) -----
  const [runtime, setRuntime] = useState<SpiderRuntimeStatus | null>(null);
  const [runtimeBusy, setRuntimeBusy] = useState<string | null>(null);
  const loadRuntime = useCallback(async () => {
    try {
      const st = await call<SpiderRuntimeStatus>('spider_runtime_status');
      if (mountedRef.current) setRuntime(st);
    } catch (e) {
      if (mountedRef.current) toast(errorMessage(e), 'error');
    }
  }, [toast]);
  useEffect(() => {
    void loadRuntime();
    const t = window.setInterval(() => void loadRuntime(), 15000);
    return () => window.clearInterval(t);
  }, [loadRuntime]);
  const runtimeAction = async (name: 'start' | 'stop' | 'restart' | 'refresh') => {
    if (runtimeBusy) return;
    if (name === 'refresh') {
      await loadRuntime();
      return;
    }
    setRuntimeBusy(name);
    try {
      const st = await call<SpiderRuntimeStatus>(`spider_runtime_${name}`);
      if (mountedRef.current) setRuntime(st);
      toast(st.reachable ? 'Guard Spider 运行时已就绪' : st.message || '操作完成', st.reachable ? 'success' : 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
      await loadRuntime();
    } finally {
      if (mountedRef.current) setRuntimeBusy(null);
    }
  };
  // ----- cache purge -----
  const [purging, setPurging] = useState(false);
  const purgeCache = async (olderThanDays?: number) => {
    if (purging) return;
    if (olderThanDays === undefined) {
      const ok = await confirm({
        title: '清理全部海报缓存',
        message: '将删除本机缓存的所有海报图片（不影响收藏、历史与配置）。下次浏览时海报会重新下载缓存。',
        confirmText: '清理全部',
        cancelText: '取消',
        danger: false,
      });
      if (!ok) return;
    }
    setPurging(true);
    try {
      const res = await call<PosterPurgeResult>(
        'poster_cache_purge',
        olderThanDays === undefined ? {} : { olderThanDays },
      );
      toast(`已清理 ${res?.removed_files ?? 0} 个缓存文件，释放 ${formatBytes(res?.freed_bytes ?? 0)}`, 'success');
      await loadDiag();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      if (mountedRef.current) setPurging(false);
    }
  };

  // ----- trusted targets -----
  const [targets, setTargets] = useState<TrustedTarget[]>([]);
  const [targetsLoading, setTargetsLoading] = useState(true);
  const [targetsError, setTargetsError] = useState<string | null>(null);
  const [targetInput, setTargetInput] = useState('');
  const [scopeInput, setScopeInput] = useState<'both' | 'config_metadata' | 'media_playback'>('both');
  const [noteInput, setNoteInput] = useState('');
  const [targetBusy, setTargetBusy] = useState(false);
  const [targetFormError, setTargetFormError] = useState<string | null>(null);

  const loadTargets = useCallback(async () => {
    setTargetsLoading(true);
    setTargetsError(null);
    try {
      const list = await call<TrustedTarget[]>('trusted_target_list');
      if (mountedRef.current) setTargets(list ?? []);
    } catch (e) {
      if (mountedRef.current) {
        setTargetsError(errorMessage(e));
        setTargets([]);
      }
    } finally {
      if (mountedRef.current) setTargetsLoading(false);
    }
  }, []);

  const addTarget = async () => {
    if (targetBusy) return;
    const t = targetInput.trim();
    if (!t) {
      setTargetFormError('请输入主机名、*.域名 或内网 IPv4 网段（如 192.168.1.0/24）。');
      return;
    }
    setTargetBusy(true);
    setTargetFormError(null);
    try {
      const added = await call<TrustedTarget>('trusted_target_add', {
        target: t,
        scope: scopeInput,
        note: noteInput.trim() || undefined,
      });
      if (!mountedRef.current) return;
      toast(`已将 ${added?.target || t} 加入受信任目标`, 'success');
      setTargetInput('');
      setNoteInput('');
      await loadTargets();
      void loadDiag();
    } catch (e) {
      if (mountedRef.current && e) {
        setTargetFormError(
          errorCode(e) === 2002
            ? `${errorMessage(e)}。云元数据地址始终被拦截，无法加入信任列表。`
            : errorMessage(e),
        );
      }
    } finally {
      if (mountedRef.current) setTargetBusy(false);
    }
  };

  const removeTarget = async (t: TrustedTarget) => {
    const ok = await confirm({
      title: '移除受信任目标',
      message: `移除后，应用将不再允许访问「${t.target}」（${scopeLabel(t.scope)}），相关站点或媒体可能无法加载。`,
      confirmText: '移除',
      cancelText: '取消',
      danger: true,
    });
    if (!ok) return;
    try {
      await call('trusted_target_remove', { id: t.id });
      toast(`已移除受信任目标 ${t.target}`, 'info');
      await loadTargets();
      void loadDiag();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  // ----- telemetry export -----
  const [exporting, setExporting] = useState(false);
  const [telemetryCsv, setTelemetryCsv] = useState<string | null>(null);
  const exportTelemetry = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const res = await call<{ csv: string }>('telemetry_export', {});
      if (mountedRef.current) setTelemetryCsv(res?.csv ?? '');
    } catch (e) {
      toast(`导出失败：${errorMessage(e)}`, 'error');
    } finally {
      if (mountedRef.current) setExporting(false);
    }
  };

  useEffect(() => {
    void loadProfiles();
    void loadDiag();
    void loadTargets();
  }, [loadProfiles, loadDiag, loadTargets]);

  const changeTheme = (v: 'deep' | 'light' | 'system') => {
    void setSetting('theme', v);
    track('theme_change', { theme: v });
  };

  const enabledProfileCount = profiles.filter((p) => p.enabled).length;
  const cacheSummary = diag
    ? `${formatBytes(diag.cache_bytes)}（海报文件 ${diag.poster_files} 个）`
    : diagLoading
      ? '正在统计…'
      : '—';

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">设置</h1>
          <div className="page-sub">外观、播放、外部播放器、网络安全与本地数据 · 所有设置仅保存在本机</div>
        </div>
      </div>

      <div className="settings-layout">
        {/* ---------------- Appearance ---------------- */}
        <section className="settings-section">
          <div className="settings-section-head">
            <Palette size={18} />
            外观与动效
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">主题风格</div>
              <div className="setting-desc">深邃深色带来影院氛围，浅色适合明亮环境，也可以跟随系统自动切换。</div>
            </div>
            <div className="setting-control">
              <Segmented
                ariaLabel="主题风格"
                value={settings.theme}
                onChange={changeTheme}
                options={[
                  { value: 'deep', label: '深邃深色' },
                  { value: 'light', label: '浅色' },
                  { value: 'system', label: '跟随系统' },
                ]}
              />
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">减少动态效果</div>
              <div className="setting-desc">关闭聚焦缩放、卡片倾斜、视差与页面过渡动画，让操作更安静，也适合对动态效果敏感的用户。</div>
            </div>
            <div className="setting-control">
              <Switch
                checked={settings.reduce_motion}
                label="减少动态效果"
                onChange={(next) => void setSetting('reduce_motion', next)}
              />
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">性能模式</div>
              <div className="setting-desc">降低背景模糊、阴影与动画开销，在低配置设备上保持流畅。</div>
            </div>
            <div className="setting-control">
              <Switch
                checked={settings.perf_mode}
                label="性能模式"
                onChange={(next) => void setSetting('perf_mode', next)}
              />
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">浏览视图</div>
              <div className="setting-desc">电影、剧集、动漫浏览页的默认展示方式：大幅海报墙，或更紧凑的列表。可随时在浏览页内切换。</div>
            </div>
            <div className="setting-control">
              <Segmented
                ariaLabel="浏览视图"
                value={settings.view_mode}
                onChange={(v) => void setSetting('view_mode', v)}
                options={[
                  { value: 'poster', label: '海报' },
                  { value: 'list', label: '列表' },
                ]}
              />
            </div>
          </div>
        </section>

        {/* ---------------- Spider runtime ---------------- */}
        <section className="settings-section">
          <div className="settings-section-head">
            <Activity size={18} />
            Spider 运行时（TVBox 加固插件 / JS 蜘蛛）
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">
                内置 Guard Runtime · {runtime?.reachable ? '运行中' : runtime?.enabled === false ? '已关闭' : '未运行'}
              </div>
              <div className="setting-desc">
                {runtime?.message ?? '正在检测 Spider 运行时…'}
                {runtime ? ` · 端口 ${runtime.host_port} · 已缓存插件 ${runtime.plugins_cached} 个` : ''}
              </div>
              {runtime && (
                <div className="setting-desc" style={{ marginTop: 4 }}>
                  运行库：
                  {runtime.runtime_installed
                    ? `${runtime.java_path ?? '已安装'}（占用约 ${runtime.runtime_size_mb ?? 0} MB）`
                    : `首次启动自动解压（约 ${runtime.bundle_size_mb ?? 44} MB 内置包）`}
                </div>
              )}
            </div>
            <div className="setting-control" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                data-focusable
                disabled={!!runtimeBusy}
                onClick={() => void runtimeAction('start')}
              >
                {runtimeBusy === 'start' ? '启动中…' : '启动'}
              </button>
              <button
                type="button"
                className="btn btn-soft"
                data-focusable
                disabled={!!runtimeBusy}
                onClick={() => void runtimeAction('restart')}
              >
                {runtimeBusy === 'restart' ? '重启中…' : '重启'}
              </button>
              <button
                type="button"
                className="btn btn-soft"
                data-focusable
                disabled={!!runtimeBusy}
                onClick={() => void runtimeAction('stop')}
              >
                {runtimeBusy === 'stop' ? '停止中…' : '停止'}
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">无需模拟器 / 第三方软件</div>
              <div className="setting-desc">
                加固 Guard Spider（csp_*Guard 加密 Dex + ARM 原生解密器）由应用内置的轻量 Guard Runtime 直接运行：
                本机 JVM 侧车进程 + Unicorn 模拟解密，不需要安装雷电 / 夜神等安卓模拟器，也不会启动安卓桌面。
                普通 JSON 接口和 JS 蜘蛛不使用该运行库。
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- Playback ---------------- */}
        <section className="settings-section">
          <div className="settings-section-head">
            <PlayCircle size={18} />
            播放
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">自动连播下一集</div>
              <div className="setting-desc">当前剧集播放结束后，倒计时自动开始播放下一集；期间可以随时取消。</div>
            </div>
            <div className="setting-control">
              <Switch
                checked={settings.autoplay}
                label="自动连播下一集"
                onChange={(next) => void setSetting('autoplay', next)}
              />
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">继续播放提示</div>
              <div className="setting-desc">影片存在未看完的进度时，打开播放器后询问「继续播放」或「从头播放」。</div>
            </div>
            <div className="setting-control">
              <Switch
                checked={settings.resume_prompt}
                label="继续播放提示"
                onChange={(next) => void setSetting('resume_prompt', next)}
              />
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">默认倍速</div>
              <div className="setting-desc">
                首次播放某部作品时使用的速度。在播放器内调整后会按作品单独记住；切换来源、线路或下一集时保持当前倍速。
              </div>
            </div>
            <div className="setting-control">
              <div className="pref-chips" role="radiogroup" aria-label="默认倍速">
                {SPEED_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={playerPrefs.defaultRate === s}
                    className={`chip-btn${playerPrefs.defaultRate === s ? ' is-active' : ''}`}
                    data-focusable
                    onClick={() =>
                      updatePlayerPrefs(
                        { defaultRate: s },
                        `默认倍速已设为 ${formatRate(s)}${s === 1 ? '（正常）' : ''}`,
                      )
                    }
                  >
                    {formatRate(s)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">默认片头跳过</div>
              <div className="setting-desc">
                对没有单独设置的作品生效：关闭不处理；提示会在播放到片头区间时显示「跳过片头」按钮；自动会在进入区间时直接跳过。
                每部作品的片头 / 片尾时间与方式可在播放器的「跳过」面板中单独设置。
              </div>
            </div>
            <div className="setting-control">
              <Segmented
                ariaLabel="默认片头跳过"
                value={playerPrefs.defaultIntroMode}
                onChange={(v) =>
                  updatePlayerPrefs({ defaultIntroMode: v }, `默认片头跳过已设为「${SKIP_MODE_LABEL[v]}」`)
                }
                options={SKIP_MODES.map((m) => ({ value: m, label: SKIP_MODE_LABEL[m] }))}
              />
            </div>
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">默认片尾跳过</div>
              <div className="setting-desc">
                播放到片尾区间时：提示会显示「跳过片尾」按钮，自动会跳过片尾并播放下一集（已是最后一集时结束本集）。
              </div>
            </div>
            <div className="setting-control">
              <Segmented
                ariaLabel="默认片尾跳过"
                value={playerPrefs.defaultOutroMode}
                onChange={(v) =>
                  updatePlayerPrefs({ defaultOutroMode: v }, `默认片尾跳过已设为「${SKIP_MODE_LABEL[v]}」`)
                }
                options={SKIP_MODES.map((m) => ({ value: m, label: SKIP_MODE_LABEL[m] }))}
              />
            </div>
          </div>

          <div className="setting-block">
            <div className="setting-text">
              <div className="setting-label">默认 User-Agent</div>
              <div className="setting-desc">
                用于站点接口与媒体请求的 User-Agent。留空时使用应用内置的默认值；部分站点可能需要特定的 UA 才能正常访问。
              </div>
            </div>
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              <input
                className="input"
                data-focusable
                value={ua}
                maxLength={512}
                spellCheck={false}
                disabled={uaBusy}
                placeholder="留空使用内置默认 User-Agent"
                aria-label="默认 User-Agent"
                style={{ flex: 1, minWidth: 220, height: 38 }}
                onChange={(e) => {
                  setUa(e.target.value);
                  setUaError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void saveUa();
                  }
                }}
              />
              {uaDirty && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  data-focusable
                  disabled={uaBusy}
                  onClick={() => {
                    setUa(settings.default_ua || '');
                    setUaError(null);
                  }}
                >
                  还原
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                data-focusable
                disabled={!uaDirty || uaBusy}
                onClick={() => void saveUa()}
              >
                {uaBusy ? '正在保存…' : '保存'}
              </button>
            </div>
            {uaError && <span className="field-error">{uaError}</span>}
          </div>
        </section>

        {/* ---------------- External players ---------------- */}
        <section className="settings-section">
          <div className="settings-section-head">
            <AppWindow size={18} />
            外部播放器
          </div>

          <div className="setting-block">
            <div className="row between" style={{ alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div className="setting-text">
                <div className="setting-label">播放器列表</div>
                <div className="setting-desc">
                  在详情页或播放器中选择「外部播放」时，会列出这里已启用的播放器。播放地址通过本地代理转发；启动失败时不会自动回退，由你决定下一步。
                </div>
              </div>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  data-focusable
                  disabled={profilesLoading}
                  onClick={() => void loadProfiles()}
                >
                  {profilesLoading ? <span className="spinner sm" /> : <RefreshCw size={14} />}
                  重新检测
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  data-focusable
                  onClick={() => setProfileModal({})}
                >
                  <Plus size={15} />
                  添加播放器
                </button>
              </div>
            </div>

            {profilesLoading && profiles.length === 0 ? (
              <LoadingBlock label="正在检测可用的外部播放器…" />
            ) : profilesError ? (
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <div className="error-box grow">
                  <b>无法读取播放器列表：</b>
                  {profilesError}
                </div>
                <button type="button" className="btn btn-soft btn-sm" data-focusable onClick={() => void loadProfiles()}>
                  <RefreshCw size={14} />
                  重试
                </button>
              </div>
            ) : profiles.length === 0 ? (
              <StateView
                kind="external-missing"
                compact
                title="还没有配置外部播放器"
                description="点击「添加播放器」，填写本机播放器可执行文件路径与参数模板即可。"
                actions={
                  <button
                    type="button"
                    className="btn btn-primary"
                    data-focusable
                    data-autofocus
                    onClick={() => setProfileModal({})}
                  >
                    <Plus size={15} />
                    添加播放器
                  </button>
                }
              />
            ) : (
              <div className="profile-list">
                {profiles.map((p) => {
                  const isSystem = p.preset_key === 'system';
                  const pathText = isSystem
                    ? '由系统默认关联程序打开'
                    : p.resolved_path || p.executable_path || (p.detected ? '使用预设路径' : '未设置路径');
                  const missing = !isSystem && !p.detected;
                  const hasErrorPath = !isSystem && !p.detected && !p.executable_path && !p.resolved_path;
                  return (
                    <div key={p.id} className="profile-row">
                      <div className="profile-main">
                        <div className="profile-name">
                          <span>{p.name}</span>
                          {p.is_builtin && <span className="chip">内置预设</span>}
                          {!p.enabled && <span className="chip chip-warning">已停用</span>}
                          {isSystem ? (
                            <span className="chip chip-success">始终可用</span>
                          ) : p.detected ? (
                            <span className="chip chip-success">已检测到</span>
                          ) : (
                            <span className="chip chip-warning">未检测到</span>
                          )}
                        </div>
                        <div className={`profile-path${missing ? ' missing' : ''}`} title={pathText}>
                          {hasErrorPath ? '未检测到预设路径，请编辑并手动填写可执行文件路径' : pathText}
                        </div>
                        <div className="profile-path" style={{ opacity: 0.75 }} title={p.args_template}>
                          参数模板：{p.args_template}
                        </div>
                      </div>
                      <div className="row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          data-focusable
                          onClick={() => setProfileModal({ profile: p })}
                        >
                          <Pencil size={14} />
                          编辑
                        </button>
                        {!p.is_builtin && (
                          <button
                            type="button"
                            className="icon-btn"
                            data-focusable
                            title="删除播放器配置"
                            aria-label={`删除播放器配置 ${p.name}`}
                            onClick={() => void deleteProfile(p)}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="field-hint">
              当前 {enabledProfileCount} / {profiles.length} 个播放器配置可用。参数模板必须包含 <code>{'{url}'}</code>，也可以使用{' '}
              <code>{'{title}'}</code>；内置预设留空路径时会按常见安装位置与 PATH 自动检测。
            </div>
          </div>
        </section>

        {/* ---------------- Network security ---------------- */}
        <section className="settings-section">
          <div className="settings-section-head">
            <ShieldCheck size={18} />
            网络安全
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">允许访问局域网元数据</div>
              <div className="setting-desc">
                允许站点接口与配置拉取访问局域网（内网）地址，例如自建在 NAS 上的站点。开启后仍需在下方把具体主机加入「受信任目标」才会真正放行；云元数据地址始终被拦截。
              </div>
            </div>
            <div className="setting-control">
              <Switch
                checked={settings.allow_lan_metadata}
                label="允许访问局域网元数据"
                onChange={(next) => void setSetting('allow_lan_metadata', next)}
              />
            </div>
          </div>

          <div className="setting-block">
            <div className="setting-text">
              <div className="setting-label">受信任目标</div>
              <div className="setting-desc">
                默认只允许公网地址以及本机海报缓存与本地代理。要让自建站点或内网媒体服务器可被访问，请将目标加入信任列表，并限定它的用途范围。云元数据地址（如 169.254.169.254）始终禁止，无法添加。
              </div>
            </div>

            {targetsLoading && targets.length === 0 ? (
              <LoadingBlock label="正在加载受信任目标…" />
            ) : targetsError ? (
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <div className="error-box grow">
                  <b>无法加载受信任目标：</b>
                  {targetsError}
                </div>
                <button type="button" className="btn btn-soft btn-sm" data-focusable onClick={() => void loadTargets()}>
                  <RefreshCw size={14} />
                  重试
                </button>
              </div>
            ) : targets.length === 0 ? (
              <div className="field-hint" style={{ marginTop: 0 }}>
                尚未添加任何受信任目标。
              </div>
            ) : (
              <div className="target-list">
                {targets.map((t) => (
                  <div key={t.id} className="target-row">
                    <span className="target-name">{t.target}</span>
                    <span className="chip">{scopeLabel(t.scope)}</span>
                    <span className="target-note">{t.note || '无备注'}</span>
                    <span className="field-hint" style={{ marginTop: 0 }}>
                      {timeAgo(t.created_at)}
                    </span>
                    <button
                      type="button"
                      className="icon-btn"
                      data-focusable
                      title="移除受信任目标"
                      aria-label={`移除受信任目标 ${t.target}`}
                      onClick={() => void removeTarget(t)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="target-form">
              <div className="field">
                <label className="field-label" htmlFor="trusted-target-input">
                  目标（主机名、*.域名 或内网 CIDR）
                </label>
                <input
                  id="trusted-target-input"
                  className="input"
                  data-focusable
                  value={targetInput}
                  spellCheck={false}
                  autoComplete="off"
                  disabled={targetBusy}
                  placeholder="nas.local、*.nas.local 或 192.168.1.0/24"
                  onChange={(e) => {
                    setTargetInput(e.target.value);
                    setTargetFormError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void addTarget();
                    }
                  }}
                />
              </div>
              <div className="field" style={{ flex: '0 0 170px' }}>
                <label className="field-label" htmlFor="trusted-scope-select">
                  范围
                </label>
                <SelectMenu
                  id="trusted-scope-select"
                  className="select-menu-field"
                  ariaLabel="信任范围"
                  value={scopeInput}
                  disabled={targetBusy}
                  menuWidth={210}
                  onChange={(v) => setScopeInput(v as 'both' | 'config_metadata' | 'media_playback')}
                  options={[
                    { value: 'both', label: '站点接口 + 媒体播放' },
                    { value: 'config_metadata', label: '仅站点接口' },
                    { value: 'media_playback', label: '仅媒体播放' },
                  ]}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="trusted-note-input">
                  备注（可选）
                </label>
                <input
                  id="trusted-note-input"
                  className="input"
                  data-focusable
                  value={noteInput}
                  maxLength={200}
                  disabled={targetBusy}
                  placeholder="例如：家里的 NAS"
                  onChange={(e) => setNoteInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void addTarget();
                    }
                  }}
                />
              </div>
              <button
                type="button"
                className="btn btn-primary"
                data-focusable
                disabled={targetBusy || !targetInput.trim()}
                style={{ height: 38 }}
                onClick={() => void addTarget()}
              >
                {targetBusy ? <span className="spinner sm" /> : <Plus size={15} />}
                添加
              </button>
            </div>
            {targetFormError && <span className="field-error">{targetFormError}</span>}
            <div className="field-hint">
              信任只对该目标生效：主机名匹配自身，<code>*.domain</code> 同时匹配 domain 与其子域名，CIDR 仅支持 192.168.x.x、10.x.x.x、172.16–31.x.x
              等内网 IPv4 网段。
            </div>
          </div>
        </section>

        {/* ---------------- Cache ---------------- */}
        <section className="settings-section">
          <div className="settings-section-head">
            <HardDrive size={18} />
            缓存与存储
          </div>

          <div className="setting-row">
            <div className="setting-text">
              <div className="setting-label">本地缓存占用</div>
              <div className="setting-desc">
                当前本地数据占用 <b>{cacheSummary}</b>。海报缓存可以随时清理，下次浏览时会重新下载；收藏、历史、配置与遥测不受影响。
              </div>
            </div>
            <div className="setting-control">
              <button
                type="button"
                className="btn btn-soft btn-sm"
                data-focusable
                disabled={purging}
                onClick={() => void purgeCache(30)}
              >
                清理 30 天前
              </button>
              <button
                type="button"
                className="btn btn-soft btn-sm"
                data-focusable
                disabled={purging}
                onClick={() => void purgeCache()}
              >
                {purging ? <span className="spinner sm" /> : <Trash2 size={14} />}
                清理全部缓存
              </button>
            </div>
          </div>
        </section>

        {/* ---------------- Diagnostics & telemetry ---------------- */}
        <section className="settings-section">
          <div className="settings-section-head">
            <Activity size={18} />
            诊断与遥测
          </div>

          <div className="setting-block">
            <div className="row between" style={{ alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div className="setting-text">
                <div className="setting-label">系统诊断</div>
                <div className="setting-desc">
                  以下是排查问题所需的本地运行信息。遥测只记录事件类型与匿名参数，始终保存在本机，不会上传到任何服务器。
                </div>
              </div>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  data-focusable
                  disabled={diagLoading}
                  onClick={() => void loadDiag()}
                >
                  {diagLoading ? <span className="spinner sm" /> : <RefreshCw size={14} />}
                  刷新信息
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  data-focusable
                  disabled={exporting}
                  onClick={() => void exportTelemetry()}
                >
                  {exporting ? <span className="spinner sm" /> : <Download size={14} />}
                  导出遥测 (CSV)
                </button>
              </div>
            </div>

            {diagError ? (
              <div className="error-box">
                <b>无法读取诊断信息：</b>
                {diagError}
              </div>
            ) : !diag ? (
              <LoadingBlock label="正在读取系统诊断信息…" />
            ) : (
              <div className="diag-grid">
                <div className="diag-cell">
                  <small>应用版本</small>
                  <b>SleeTV {diag.app_version}</b>
                </div>
                <div className="diag-cell">
                  <small>操作系统</small>
                  <b>{diag.os_version}</b>
                </div>
                <div className="diag-cell">
                  <small>WebView2 版本</small>
                  <b>{diag.webview2_version || '—'}</b>
                </div>
                <div className="diag-cell">
                  <small>本地代理端口</small>
                  <b>{diag.proxy_port}</b>
                </div>
                <div className="diag-cell">
                  <small>配置源 / 站点</small>
                  <b>
                    {diag.source_count} 个配置源 · {diag.site_count} 个站点
                  </b>
                </div>
                <div className="diag-cell">
                  <small>受信任目标</small>
                  <b>{diag.trusted_target_count} 个</b>
                </div>
                <div className="diag-cell">
                  <small>本地缓存占用</small>
                  <b>
                    {formatBytes(diag.cache_bytes)} · {diag.poster_files} 个海报文件
                  </b>
                </div>
                <div className="diag-cell">
                  <small>数据目录</small>
                  <b>{diag.data_dir}</b>
                </div>
                <div className="diag-cell">
                  <small>数据库文件</small>
                  <b>{diag.db_path}</b>
                </div>
                <div className="diag-cell">
                  <small>日志文件</small>
                  <b>{diag.log_path}</b>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ---------------- About & compliance ---------------- */}
        <section className="settings-section">
          <div className="settings-section-head">
            <Info size={18} />
            关于与合规
          </div>

          <div className="about-text">
            <b>SleeTV 1.0.0</b> · 本地影视聚合播放器（Tauri 2 + WebView2）。
            <br />
            SleeTV 是空壳应用：不内置任何内容源、直播源、频道或示例内容，所有站点与直播配置均由你自行导入并管理。应用不会执行配置中的 JAR、Python 或
            JavaScript 脚本，也不提供任何 DRM 破解或绕过能力。收藏、观看历史、播放进度、设置与遥测数据全部保存在本机数据库中，遥测不记录影片标题、URL
            或搜索关键词等明文信息。
            <br />
            合规确认版本：{compliance?.version ?? '—'}
            {compliance?.confirmed_at ? ` · 确认于 ${formatDateTime(compliance.confirmed_at)}` : ' · 尚未确认'}
          </div>

          <div className="setting-row" style={{ flexWrap: 'wrap', gap: 8 }}>
            <span className="chip">空壳应用</span>
            <span className="chip">仅本地存储</span>
            <span className="chip">无 DRM 绕过</span>
            <span className="chip">无全局 TLS 开关</span>
            <span className="chip">云元数据始终拦截</span>
          </div>
        </section>
      </div>

      {profileModal && (
        <ProfileModal
          profile={profileModal.profile}
          onClose={() => setProfileModal(null)}
          onSaved={() => {
            void loadProfiles();
          }}
        />
      )}
      {telemetryCsv !== null && <TelemetryModal csv={telemetryCsv} onClose={() => setTelemetryCsv(null)} />}
    </div>
  );
}
