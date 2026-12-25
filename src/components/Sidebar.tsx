import {
  Bookmark,
  Clapperboard,
  Cloud,
  Database,
  Film,
  History as HistoryIcon,
  MicVocal,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Radio,
  Search,
  Settings,
  Sparkles,
  Tv,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '../store';
import type { Route } from '../types';

interface NavEntry {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Tooltip / description shown in the collapsed rail. */
  hint?: string;
  route: Route;
  isActive: (route: Route) => boolean;
}

interface NavGroup {
  label: string;
  items: NavEntry[];
}

const GROUPS: NavGroup[] = [
  {
    label: '发现',
    items: [
      {
        key: 'home',
        label: '现在观看',
        icon: Clapperboard,
        hint: '首页与继续观看',
        route: { name: 'home' },
        isActive: (r) => r.name === 'home',
      },
      {
        key: 'search',
        label: '搜索',
        icon: Search,
        hint: '聚合搜索全部来源',
        route: { name: 'search' },
        isActive: (r) => r.name === 'search',
      },
      {
        key: 'movie',
        label: '电影',
        icon: Film,
        hint: '浏览全部来源的电影',
        route: { name: 'collection', kind: 'movie' },
        isActive: (r) => r.name === 'collection' && r.kind === 'movie',
      },
      {
        key: 'series',
        label: '剧集',
        icon: Tv,
        hint: '浏览全部来源的剧集',
        route: { name: 'collection', kind: 'series' },
        isActive: (r) => r.name === 'collection' && r.kind === 'series',
      },
      {
        key: 'variety',
        label: '综艺',
        icon: MicVocal,
        hint: '浏览全部来源的综艺',
        route: { name: 'collection', kind: 'variety' },
        isActive: (r) => r.name === 'collection' && r.kind === 'variety',
      },
      {
        key: 'anime',
        label: '动漫',
        icon: Sparkles,
        hint: '浏览全部来源的动漫',
        route: { name: 'collection', kind: 'anime' },
        isActive: (r) => r.name === 'collection' && r.kind === 'anime',
      },
    ],
  },
  {
    label: '我的',
    items: [
      {
        key: 'favorites',
        label: '片单',
        icon: Bookmark,
        hint: '收藏的影视与直播频道',
        route: { name: 'favorites' },
        isActive: (r) => r.name === 'favorites',
      },
      {
        key: 'history',
        label: '观看历史',
        icon: HistoryIcon,
        hint: '继续观看与历史记录',
        route: { name: 'history' },
        isActive: (r) => r.name === 'history',
      },
      {
        key: 'pan',
        label: '网盘',
        icon: Cloud,
        hint: '扫码登录夸克 / UC / 阿里 / 百度网盘',
        route: { name: 'pan' },
        isActive: (r) => r.name === 'pan',
      },
      {
        key: 'live',
        label: '直播',
        icon: Radio,
        hint: '直播频道',
        route: { name: 'live' },
        isActive: (r) => r.name === 'live',
      },
    ],
  },
  {
    label: '系统',
    items: [
      {
        key: 'settings',
        label: '设置',
        icon: Settings,
        hint: '播放、外观与配置源',
        route: { name: 'settings' },
        isActive: (r) => r.name === 'settings' || r.name === 'sources',
      },
    ],
  },
];

export function Sidebar() {
  const { route, navigate, activeSource, enabledSites, settings, setSetting } = useStore();
  const collapsed = Boolean(settings.sidebar_collapsed);
  const toggleCollapsed = () => {
    void setSetting('sidebar_collapsed', !collapsed);
  };

  return (
    <aside className={`sidebar${collapsed ? ' is-collapsed' : ''}`} aria-label="侧边栏">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          <Play size={17} fill="currentColor" />
        </div>
        <div className="brand-name">
          Slee<span>TV</span>
        </div>
      </div>

      <nav className="nav-list" aria-label="主导航">
        {GROUPS.map((group) => (
          <div className="nav-group" key={group.label}>
            <div className="nav-group-label" aria-hidden="true">
              <span>{group.label}</span>
            </div>
            {group.items.map(({ key, label, hint, icon: Icon, route: target, isActive }) => {
              const active = isActive(route);
              return (
                <button
                  key={key}
                  type="button"
                  className={`nav-item${active ? ' is-active' : ''}`}
                  data-focusable
                  aria-current={active ? 'page' : undefined}
                  aria-label={label}
                  title={hint ? `${label} · ${hint}` : label}
                  onClick={() => navigate(target)}
                >
                  <Icon size={19} aria-hidden="true" />
                  <span className="nav-label">{label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="side-foot">
        <button
          type="button"
          className="source-chip"
          data-focusable
          onClick={() => navigate({ name: 'sources' })}
          title="配置源"
          aria-label={`配置源：${activeSource ? activeSource.name : '未配置内容源'}`}
        >
          <span className="source-chip-icon">
            <Database size={16} />
          </span>
          <span className="source-chip-text">
            <b>{activeSource ? activeSource.name : '未配置内容源'}</b>
            <small>{activeSource ? `${enabledSites.length} 个站点启用` : '点击导入配置'}</small>
          </span>
        </button>
        <div className="side-foot-row">
          <div className="side-version">SleeTV 1.0.0</div>
          <button
            type="button"
            className="side-toggle"
            data-focusable
            aria-label={collapsed ? '展开侧栏' : '收起侧栏'}
            title={collapsed ? '展开侧栏' : '收起侧栏'}
            aria-expanded={!collapsed}
            onClick={toggleCollapsed}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            <span className="side-toggle-label">{collapsed ? '展开' : '收起'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
