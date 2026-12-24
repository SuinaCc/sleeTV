import {
  Database,
  Heart,
  History as HistoryIcon,
  Home,
  Play,
  Search,
  Settings,
  Tv,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '../store';

interface NavEntry {
  name: 'home' | 'search' | 'live' | 'favorites' | 'history' | 'settings';
  label: string;
  icon: LucideIcon;
}

const NAV: NavEntry[] = [
  { name: 'home', label: '首页', icon: Home },
  { name: 'search', label: '搜索', icon: Search },
  { name: 'live', label: '直播', icon: Tv },
  { name: 'favorites', label: '收藏', icon: Heart },
  { name: 'history', label: '历史', icon: HistoryIcon },
  { name: 'settings', label: '设置', icon: Settings },
];

export function Sidebar() {
  const { route, navigate, activeSource, enabledSites } = useStore();
  return (
    <aside className="sidebar" aria-label="侧边栏">
      <div className="brand">
        <div className="brand-mark">
          <Play size={17} fill="currentColor" />
        </div>
        <div className="brand-name">
          Slee<span>TV</span>
        </div>
      </div>

      <nav className="nav-list" aria-label="主导航">
        {NAV.map(({ name, label, icon: Icon }) => {
          const active = route.name === name;
          return (
            <button
              key={name}
              type="button"
              className={`nav-item${active ? ' is-active' : ''}`}
              data-focusable
              aria-current={active ? 'page' : undefined}
              onClick={() => navigate({ name })}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="side-foot">
        <button
          type="button"
          className="source-chip"
          data-focusable
          onClick={() => navigate({ name: 'sources' })}
          title="配置源"
        >
          <span className="source-chip-icon">
            <Database size={16} />
          </span>
          <span className="source-chip-text">
            <b>{activeSource ? activeSource.name : '未配置内容源'}</b>
            <small>
              {activeSource ? `${enabledSites.length} 个站点启用` : '点击导入配置'}
            </small>
          </span>
        </button>
        <div className="side-version">SleeTV 1.0.0</div>
      </div>
    </aside>
  );
}
