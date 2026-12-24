import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Database,
  FileJson,
  Globe,
  HardDrive,
  Play,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { ImportModal } from '../components/ImportModal';
import { call, errorMessage } from '../lib/ipc';
import { useStore } from '../store';

export function Onboarding() {
  const { finishOnboarding, toast, refreshMeta, bumpCatalog } = useStore();
  const [step, setStep] = useState<'notice' | 'import'>('notice');
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [importTab, setImportTab] = useState<'url' | 'local' | null>(null);
  const [importedName, setImportedName] = useState<string | null>(null);
  const [importedSites, setImportedSites] = useState(0);

  const confirm = async () => {
    if (!accepted || busy) return;
    setBusy(true);
    try {
      await call('compliance_confirm', { accepted: true });
      setStep('import');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setBusy(true);
    try {
      await finishOnboarding();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="onboarding">
      <div className="onboarding-card">
        <div className="ob-brand">
          <div className="brand-mark">
            <Play size={19} fill="currentColor" />
          </div>
          <div className="brand-name">
            Slee<span>TV</span>
          </div>
        </div>

        {step === 'notice' ? (
          <>
            <div>
              <div className="ob-title">开始之前，请先了解 SleeTV</div>
              <p className="ob-lead" style={{ marginTop: 10 }}>
                SleeTV 是一个本地运行的影视聚合播放器。应用本身不内置任何内容源、直播源或示例内容，所有站点配置都由你自行导入和管理。
              </p>
            </div>

            <div className="ob-list">
              <div className="ob-item">
                <span className="ob-item-icon">
                  <Database size={15} />
                </span>
                <div>
                  <b>空壳应用。</b>不附带任何演示内容；导入配置前不会有任何站点或影片数据。
                </div>
              </div>
              <div className="ob-item">
                <span className="ob-item-icon">
                  <ShieldCheck size={15} />
                </span>
                <div>
                  <b>不绕过 DRM，不执行脚本。</b>仅解析常规 JSON 配置与公开接口，绝不运行配置中的 JAR / Python / JavaScript 爬虫脚本。
                </div>
              </div>
              <div className="ob-item">
                <span className="ob-item-icon">
                  <HardDrive size={15} />
                </span>
                <div>
                  <b>数据只存在本机。</b>收藏、历史、播放进度、设置与日志均保存在本地；遥测不记录影片标题、地址或任何明文内容。
                </div>
              </div>
              <div className="ob-item">
                <span className="ob-item-icon">
                  <Sparkles size={15} />
                </span>
                <div>
                  <b>合法使用。</b>请仅导入你有权访问的内容源，并遵守所在地区的法律法规以及内容提供方的使用条款。因使用第三方内容源产生的任何问题由使用者自行承担。
                </div>
              </div>
            </div>

            <button
              type="button"
              className={`ob-check${accepted ? ' on' : ''}`}
              data-focusable
              data-autofocus
              aria-pressed={accepted}
              onClick={() => setAccepted((v) => !v)}
            >
              <span className={`checkbox${accepted ? ' on' : ''}`}>
                <Check size={14} strokeWidth={3} />
              </span>
              <span>我已阅读并理解以上说明，知晓 SleeTV 不含任何内置内容，并将合法、合规地使用本软件。</span>
            </button>

            <div className="ob-foot">
              <span className="hint">确认后将记录合规确认版本，之后可在「设置 → 关于与合规」查看。</span>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                data-focusable
                disabled={!accepted || busy}
                onClick={() => void confirm()}
              >
                {busy ? '正在确认…' : '同意并继续'}
                <ArrowRight size={18} />
              </button>
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="ob-title">导入一个内容源配置</div>
              <p className="ob-lead" style={{ marginTop: 10 }}>
                你需要提供一份 JSON 配置（包含站点列表，可附带直播源）。导入后可以随时在「配置源」中刷新、启用/停用或删除它。
              </p>
            </div>

            {importedName ? (
              <>
                <div className="ob-list">
                  <div className="ob-item">
                    <span className="ob-item-icon">
                      <UserCheck size={15} />
                    </span>
                    <div>
                      <b>已导入「{importedName}」</b>，包含 {importedSites} 个站点。现在可以开始浏览了。
                    </div>
                  </div>
                </div>
                <div className="ob-import-options">
                  <button
                    type="button"
                    className="ob-option"
                    data-focusable
                    onClick={() => {
                      setImportedName(null);
                      setImportTab('url');
                    }}
                  >
                    <b>
                      <Database size={17} />
                      继续导入其他配置源
                    </b>
                    <span>可以同时保留多个配置源，并在顶栏随时切换。</span>
                  </button>
                </div>
                <div className="ob-foot">
                  <span className="hint">站点内容来自你导入的配置源，与 SleeTV 官方无关。</span>
                  <button
                    type="button"
                    className="btn btn-primary btn-lg"
                    data-focusable
                    data-autofocus
                    disabled={busy}
                    onClick={() => void finish()}
                  >
                    开始使用
                    <ArrowRight size={18} />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="ob-import-options">
                  <button
                    type="button"
                    className="ob-option"
                    data-focusable
                    data-autofocus
                    onClick={() => setImportTab('url')}
                  >
                    <b>
                      <Globe size={17} />
                      从网络地址导入
                    </b>
                    <span>输入配置文件的 JSON 链接，应用会拉取并解析站点（不会执行任何脚本）。</span>
                  </button>
                  <button type="button" className="ob-option" data-focusable onClick={() => setImportTab('local')}>
                    <b>
                      <FileJson size={17} />
                      从本地文件导入
                    </b>
                    <span>选择电脑上的 JSON 配置文件，文件只会被本地读取。</span>
                  </button>
                </div>
                <div className="ob-foot">
                  <span className="hint">还没有配置？跳过 onboarding 后仍可随时在「配置源」中导入。</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-lg"
                    data-focusable
                    disabled={busy}
                    onClick={() => void finish()}
                  >
                    稍后再说，先进入应用
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {importTab && (
        <ImportModal
          top
          initialTab={importTab}
          onClose={() => setImportTab(null)}
          onImported={(res) => {
            setImportedName(res.config_source.name);
            setImportedSites(res.site_count);
            void refreshMeta().then(() => bumpCatalog());
          }}
        />
      )}
    </div>
  );
}
