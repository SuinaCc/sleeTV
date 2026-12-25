// Dev-only mock backend for the browser preview (`pnpm dev` outside Tauri).
//
// Loaded lazily behind `import.meta.env.DEV && !isTauri` in main.tsx, so it is
// stripped from production bundles. Every title, site, channel and URL below
// is fictional; nothing here touches the network. State lives only in this
// browser's localStorage so the preview survives reloads.
//
// URL flags for previewing edge states:
//   ?fresh=1  reset the compliance confirmation (show onboarding again)
//   ?crash=1  report a simulated crash on session_start (recovery prompt)

import { SleetError } from '../lib/ipc';
import type {
  Category,
  ComplianceStatus,
  ConfigChangedEvent,
  ConfigSourceImportResult,
  ConfigSourceView,
  Detail,
  Diagnostics,
  Episode,
  ExternalLaunchResult,
  ExternalPlayerProfile,
  Favorite,
  ImportProgressEvent,
  LiveChannel,
  LiveDiagnose,
  LiveGroup,
  LiveImportResult,
  LivePlayback,
  LiveSourceView,
  MediaItem,
  Page,
  PlayLine,
  PlayResolveResult,
  PosterPurgeResult,
  PosterResult,
  SearchChunkEvent,
  SearchResult,
  SessionInfo,
  SiteRef,
  SiteSearchStatus,
  SiteView,
  TrustedTarget,
  WatchHistory,
} from '../types';

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

type Args = Record<string, unknown>;

const APP_VERSION = '0.1.0-preview';
const COMPLIANCE_VERSION = 'v1';
const STATE_VERSION = 3;
const STORAGE_KEY = 'sleetv:mock-state:v3';

const num = (v: unknown, d = 0): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : d;
};
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const bool = (v: unknown): boolean => v === true;
const sleep = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms));
const nowSec = (): number => Math.floor(Date.now() / 1000);

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function clampInt(v: number, min: number, max: number, fallback: number): number {
  const n = Math.floor(Number.isFinite(v) ? v : fallback);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function hash32(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hashHex(s: string): string {
  return hash32(s).toString(16).padStart(8, '0');
}

function paginate<T>(all: T[], pageRaw: unknown, sizeRaw: unknown, defSize: number, maxSize: number): Page<T> {
  const pageSize = clampInt(num(sizeRaw, defSize), 1, maxSize, defSize);
  const total = all.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pageCount, Math.max(1, Math.floor(num(pageRaw, 1))));
  const start = (page - 1) * pageSize;
  const items = all.slice(start, start + pageSize);
  return {
    items,
    page,
    page_size: pageSize,
    total,
    page_count: pageCount,
    has_more: page < pageCount,
  };
}

function parseJsonSafe<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// Event bus
// ---------------------------------------------------------------------------

type Listener = (payload: unknown) => void;
const listeners = new Map<string, Set<Listener>>();

function emit(event: string, payload: unknown): void {
  const set = listeners.get(event);
  if (!set) return;
  for (const cb of Array.from(set)) {
    try {
      cb(payload);
    } catch (e) {
      console.error('[SleeTV mock] listener error', event, e);
    }
  }
}

function subscribe(event: string, cb: Listener): () => void {
  let set = listeners.get(event);
  if (!set) {
    set = new Set();
    listeners.set(event, set);
  }
  set.add(cb);
  return () => {
    set?.delete(cb);
  };
}

// ---------------------------------------------------------------------------
// Persisted state shape
// ---------------------------------------------------------------------------

interface SourceState {
  id: number;
  name: string;
  source_type: string;
  location: string;
  enabled: boolean;
  sort_order: number;
  parse_status: string;
  parse_error: string | null;
  last_refresh_at: number | null;
  tls_risk_acknowledged: boolean;
  created_at: number;
}

interface SiteState {
  id: number;
  config_source_id: number;
  key: string;
  name: string;
  category_type: string;
  api_url: string;
  api_type: number;
  searchable: boolean;
  filterable: boolean;
  headers_json: string;
  android_only_fields_ignored: boolean;
  available: boolean;
  unavailable_reason: string | null;
  enabled: boolean;
  sort_order: number;
}

interface LiveSourceState {
  id: number;
  name: string;
  source_type: string;
  location: string;
  enabled: boolean;
  created_at: number;
}

interface LiveGroupState {
  id: number;
  live_source_id: number;
  name: string;
  sort: number;
}

interface LiveChannelState {
  id: number;
  live_source_id: number;
  group_id: number;
  name: string;
  stream_url: string;
  tvg_id: string;
  logo: string;
  sort: number;
}

interface TelemetryRow {
  id: number;
  event_name: string;
  timestamp: number;
  params: Record<string, unknown>;
}

interface MockState {
  version: number;
  confirmed: boolean;
  confirmed_at: number | null;
  settings: Record<string, unknown>;
  sources: SourceState[];
  sites: SiteState[];
  liveSources: LiveSourceState[];
  liveGroups: LiveGroupState[];
  liveChannels: LiveChannelState[];
  favorites: Favorite[];
  history: WatchHistory[];
  trusted: TrustedTarget[];
  players: ExternalPlayerProfile[];
  telemetry: TelemetryRow[];
  seq: number;
}

const DEFAULT_SETTINGS: Record<string, unknown> = {
  theme: 'deep',
  reduce_motion: false,
  autoplay: true,
  resume_prompt: true,
  perf_mode: false,
  allow_lan_metadata: false,
  default_ua: '',
  view_mode: 'poster',
  sidebar_collapsed: false,
  active_source_id: 0,
  active_site_id: 0,
  last_page: '',
};

// Built-in external player presets (mirrors the DB seed; fictional detection).
const MOCK_POTPLAYER_PATH = 'C:\\Program Files\\DAUM\\PotPlayer\\PotPlayerMini64.exe';

const BUILTIN_PLAYERS: ExternalPlayerProfile[] = [
  {
    id: 1,
    preset_key: 'potplayer',
    name: 'PotPlayer',
    executable_path: '',
    resolved_path: '',
    args_template: '"{url}"',
    enabled: true,
    is_builtin: true,
    sort_order: 10,
    detected: false,
  },
  {
    id: 2,
    preset_key: 'vlc',
    name: 'VLC media player',
    executable_path: '',
    resolved_path: '',
    args_template: '"{url}"',
    enabled: true,
    is_builtin: true,
    sort_order: 20,
    detected: false,
  },
  {
    id: 3,
    preset_key: 'mpv',
    name: 'mpv',
    executable_path: '',
    resolved_path: '',
    args_template: '"{url}"',
    enabled: true,
    is_builtin: true,
    sort_order: 30,
    detected: false,
  },
  {
    id: 4,
    preset_key: 'mpchc',
    name: 'MPC-HC',
    executable_path: '',
    resolved_path: '',
    args_template: '"{url}"',
    enabled: true,
    is_builtin: true,
    sort_order: 40,
    detected: false,
  },
  {
    id: 5,
    preset_key: 'system',
    name: '系统默认播放器',
    executable_path: '',
    resolved_path: '',
    args_template: '{url}',
    enabled: true,
    is_builtin: true,
    sort_order: 50,
    detected: true,
  },
];

function freshState(): MockState {
  return {
    version: STATE_VERSION,
    confirmed: false,
    confirmed_at: null,
    settings: { ...DEFAULT_SETTINGS },
    sources: [],
    sites: [],
    liveSources: [],
    liveGroups: [],
    liveChannels: [],
    favorites: [],
    history: [],
    trusted: [],
    players: BUILTIN_PLAYERS.map((p) => ({ ...p })),
    telemetry: [],
    seq: 1000,
  };
}

function loadState(): MockState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MockState>;
      if (parsed && parsed.version === STATE_VERSION) {
        const base = freshState();
        const merged: MockState = {
          ...base,
          ...parsed,
          settings: { ...base.settings, ...(parsed.settings ?? {}) },
          players:
            Array.isArray(parsed.players) && parsed.players.some((p) => p && p.is_builtin)
              ? parsed.players
              : base.players,
        };
        return merged;
      }
    }
  } catch {
    /* ignore broken storage */
  }
  return freshState();
}

let state: MockState = loadState();

function save(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or unavailable: preview keeps working in memory */
  }
}

function nextId(): number {
  state.seq += 1;
  return state.seq;
}

// Preview-only URL flags.
const previewParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
const crashSim = previewParams.has('crash');
if (previewParams.has('fresh')) {
  state.confirmed = false;
  state.confirmed_at = null;
  save();
}

// ---------------------------------------------------------------------------
// Fictional catalog
// ---------------------------------------------------------------------------

const CATEGORIES: Category[] = [
  { id: 'movie', name: '电影', pid: '0' },
  { id: 'series', name: '电视剧', pid: '0' },
  { id: 'anime', name: '动漫', pid: '0' },
  { id: 'doc', name: '纪录片', pid: '0' },
  { id: 'variety', name: '综艺', pid: '0' },
];

const CATEGORY_NAME: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));

interface MockItemDef {
  slug: string;
  title: string;
  categoryId: string;
  category: string;
  year: string;
  area: string;
  lang: string;
  actor: string;
  director: string;
  remarks: string;
  episodes: number;
  unit: string;
  tagline: string;
  tint: number;
}

type DefTuple = [
  slug: string,
  title: string,
  categoryId: string,
  year: string,
  area: string,
  lang: string,
  actor: string,
  director: string,
  remarks: string,
  episodes: number,
  unit: string,
  tagline: string,
];

const ITEM_TUPLES: DefTuple[] = [
  // ----- 电影 -----
  ['m01', '星际回声', 'movie', '2024', '中国大陆', '国语', '沈知远 / 林晚星 / 周牧', '顾言', '蓝光 1080P', 1, '', '一段来自深空的信号，让沉寂多年的观测站重新亮起灯火。'],
  ['m02', '长夜将明', 'movie', '2023', '中国大陆', '国语', '陆沉舟 / 苏晚晴 / 程野', '韩叙', 'HD 中字', 1, '', '一场停电引发的连锁谜案，真相藏在城市最漫长的一夜。'],
  ['m03', '雾港谜案', 'movie', '2022', '中国香港', '粤语', '陈嘉树 / 梁若曦 / 何天成', '麦子谦', 'HD 粤语', 1, '', '码头浮尸、失踪货轮与一封迟到十年的信。'],
  ['m04', '沙海之外', 'movie', '2025', '美国', '英语', '艾登·科尔 / 米拉·陈 / 奥斯卡·里德', '诺亚·布莱克', '4K HDR', 1, '', '一支勘探队在沙海深处发现了不该存在的城市。'],
  ['m05', '午夜电台', 'movie', '2021', '日本', '日语', '佐藤遥 / 高桥凉介 / 小林葵', '山田洋平', 'HD 中字', 1, '', '每到午夜零点，电台都会接到来自明天的电话。'],
  ['m06', '白鲸之歌', 'movie', '2020', '挪威', '英语', '英格丽·索尔 / 马格努斯·林', '埃里克·霍尔', '蓝光 1080P', 1, '', '老船长与一头白鲸，在极昼的海面上互相追寻。'],
  ['m07', '山海之间', 'movie', '2024', '中国大陆', '国语', '周砚秋 / 林知夏 / 陈望', '许清和', '蓝光 1080P', 1, '', '一座跨海大桥，连接起两代人未说出口的约定。'],
  ['m08', '逆光飞行', 'movie', '2023', '中国大陆', '国语', '江野 / 宋一诺 / 白朗', '高原', 'HD 中字', 1, '', '退役飞行员带着一群少年，重新造出一架滑翔机。'],
  ['m09', '雪线以上', 'movie', '2022', '法国', '法语', '朱利安·莫罗 / 克莱尔·杜邦', '安娜·勒鲁', 'HD 中字', 1, '', '暴风雪封山之前，救援队必须找到最后一名登山者。'],
  ['m10', '时间邮差', 'movie', '2025', '英国', '英语', '利亚姆·福特 / 艾米丽·肖', '奥利弗·格兰特', '4K HDR', 1, '', '一位邮差发现，他送出的每封信都会改变一天的时间。'],
  // ----- 电视剧 -----
  ['t01', '长安夜行录', 'series', '2024', '中国大陆', '国语', '萧景行 / 温如玉 / 裴照', '沈墨', '全 24 集', 24, '集', '长安城宵禁之后，一支夜行小队专查不能见光的案子。'],
  ['t02', '深空信标', 'series', '2023', '中国大陆', '国语', '顾星河 / 夏澜 / 陆沉', '周启明', '全 16 集', 16, '集', '空间站失联第七年，信标突然再次响起。'],
  ['t03', '江南旧事', 'series', '2022', '中国大陆', '国语', '沈云生 / 苏婉 / 陆念安', '程远', '全 36 集', 36, '集', '水乡小院里的悲欢离合，横跨半个世纪。'],
  ['t04', '第七码头', 'series', '2024', '中国大陆', '国语', '林深 / 秦墨 / 赵一鸣', '陈锋', '全 12 集', 12, '集', '码头旧仓库里的一具空棺，牵出十年前的悬案。'],
  ['t05', '雾中灯塔', 'series', '2021', '英国', '英语', '亚瑟·贝尔 / 罗莎·怀特', '艾略特·布朗', '全 8 集', 8, '集', '孤岛灯塔看守人失踪，留下满墙看不懂的潮汐记录。'],
  ['t06', '群星之下', 'series', '2025', '美国', '英语', '伊森·沃克 / 诺拉·戴维斯 / 凯·安德森', '詹姆斯·卡特', '全 10 集', 10, '集', '人类第一艘世代飞船启航，目的地却在途中消失。'],
  ['t07', '北纬三十度', 'series', '2023', '中国大陆', '国语', '秦川 / 白露 / 方圆', '江涛', '全 20 集', 20, '集', '一支科考队沿着北纬三十度，追踪神秘的自然现象。'],
  ['t08', '浮生客栈', 'series', '2022', '中国大陆', '国语', '柳三变 / 阿蛮 / 掌柜', '白展', '全 30 集', 30, '集', '江湖客栈人来人往，每位客人都有一个不能说的事。'],
  ['t09', '无声证词', 'series', '2025', '韩国', '韩语', '韩志勋 / 尹素拉 / 朴俊昊', '金泰源', '全 12 集', 12, '集', '法医与检察官联手，让不会开口的证据说话。'],
  // ----- 动漫 -----
  ['a01', '星尘旅团', 'anime', '2024', '日本', '日语', '花村悠 / 神谷彻 / 水濑遥', '吉田健', '全 12 集', 12, '集', '一群少年驾驶旧飞船，沿着星尘航线寻找失落的家园。'],
  ['a02', '森林邮差', 'anime', '2023', '日本', '日语', '森川葵 / 白石凉', '藤本翔', '全 12 集', 12, '集', '小狐狸邮差穿梭森林，把信件送到每个角落。'],
  ['a03', '纸鸢与风', 'anime', '2022', '中国大陆', '国语', '林小满 / 周予安', '夏知秋', '全 12 集', 12, '集', '会飞的纸鸢带着少女，越过山野去看更大的世界。'],
  ['a04', '机械心跳', 'anime', '2025', '日本', '日语', '高木莲 / 远藤光', '黑川零', '全 12 集', 12, '集', '一台废弃机甲突然苏醒，它的核心藏着一颗人类的心脏。'],
  ['a05', '月兔工坊', 'anime', '2021', '日本', '日语', '小仓唯 / 内田彩', '森下惠', '全 12 集', 12, '集', '月亮上的兔子们开了一间工坊，专门修补地上的心愿。'],
  ['a06', '云上牧场', 'anime', '2024', '中国大陆', '国语', '陈小满 / 李一凡', '孟夏', '全 12 集', 12, '集', '云朵上的牧场里，放牧的是一群会发光的星星。'],
  ['a07', '深海少年', 'anime', '2023', '日本', '日语', '铃木苍 / 佐仓绫', '岩井透', '全 12 集', 12, '集', '少年潜入深海，寻找传说中会唱歌的蓝鲸。'],
  // ----- 纪录片 -----
  ['d01', '山河脉络', 'doc', '2024', '中国大陆', '国语', '解说：陈砚', '林远', '全 6 集', 6, '集', '沿着大江大河，讲述土地上人与水的故事。'],
  ['d02', '深海之眼', 'doc', '2023', '中国大陆', '国语', '解说：苏晴', '周海', '全 4 集', 4, '集', '跟随深潜器下潜万米，记录从未被镜头捕捉的海底世界。'],
  ['d03', '城市呼吸', 'doc', '2022', '中国大陆', '国语', '解说：方舟', '李知行', '全 5 集', 5, '集', '从清晨第一班地铁到深夜最后一盏灯，记录城市的节奏。'],
  ['d04', '荒野四季', 'doc', '2021', '英国', '英语', '解说：大卫·米勒', '萨拉·琼斯', '全 4 集', 4, '集', '用一年时间，守候一片荒野的春去秋来。'],
  ['d05', '手作时光', 'doc', '2024', '日本', '日语', '解说：中村静', '小野寺', '全 6 集', 6, '集', '拜访十二位手艺人，看时间如何被双手慢慢打磨。'],
  ['d06', '古道茶香', 'doc', '2025', '中国大陆', '国语', '解说：陆羽', '沈清', '全 4 集', 4, '集', '沿着千年茶马古道，寻访一杯茶里的山河与岁月。'],
  // ----- 综艺 -----
  ['v01', '周末厨房', 'variety', '2024', '中国大陆', '国语', '程橙 / 林可 / 大鹏', '吴桐', '全 12 期', 12, '期', '明星嘉宾走进周末厨房，用一道家常菜交换彼此的故事。'],
  ['v02', '声音实验室', 'variety', '2023', '中国大陆', '国语', '苏格 / 阿KEN', '赵一丁', '全 10 期', 10, '期', '素人唱将挑战声音改造，每一期都有一个意想不到的舞台。'],
  ['v03', '城市漫游者', 'variety', '2025', '中国大陆', '国语', '陈漫 / 鹿野', '孙浩', '全 8 期', 8, '期', '不带攻略，只带好奇心，用脚步丈量八座城市的小巷。'],
  ['v04', '灵感交易所', 'variety', '2022', '中国大陆', '国语', '李想 / 王子奇', '钱多多', '全 12 期', 12, '期', '用你的一个灵感，交换另一个陌生人的奇思妙想。'],
  ['v05', '山野露营记', 'variety', '2024', '中国大陆', '国语', '周野 / 米朵', '何川', '全 10 期', 10, '期', '一顶帐篷、一堆篝火，和朋友们在山野里度过周末。'],
  ['v06', '深夜书桌', 'variety', '2023', '中国大陆', '国语', '许知然', '沈书', '全 8 期', 8, '期', '深夜的书桌前，作家与读者聊那些改变过他们的书。'],
];

const ITEM_DEFS: MockItemDef[] = ITEM_TUPLES.map((t, idx) => ({
  slug: t[0],
  title: t[1],
  categoryId: t[2],
  category: CATEGORY_NAME[t[2]] ?? t[2],
  year: t[3],
  area: t[4],
  lang: t[5],
  actor: t[6],
  director: t[7],
  remarks: t[8],
  episodes: t[9],
  unit: t[10],
  tagline: t[11],
  tint: idx,
}));

const DEF_BY_SLUG = new Map<string, MockItemDef>(ITEM_DEFS.map((d) => [d.slug, d]));

// Poster URLs point at the reserved `.invalid` TLD; they are never fetched —
// poster_fetch turns them into inline SVG data URIs below.
function coverUrl(siteId: number, def: MockItemDef): string {
  return `https://mock.invalid/poster/${siteId}/${def.slug}?t=${encodeURIComponent(def.title)}&k=${def.tint}`;
}

function backdropUrl(siteId: number, def: MockItemDef): string {
  return `https://mock.invalid/backdrop/${siteId}/${def.slug}?t=${encodeURIComponent(def.title)}&k=${def.tint}`;
}

function descriptionOf(def: MockItemDef): string {
  return `${def.tagline} 主演：${def.actor}；主创：${def.director}。`;
}

function episodeName(def: MockItemDef, index: number): string {
  if (def.episodes <= 1 && !def.unit) return '正片';
  return `第 ${pad2(index + 1)} ${def.unit || '集'}`;
}

function buildItem(site: SiteState, def: MockItemDef): MediaItem {
  const source = state.sources.find((s) => s.id === site.config_source_id);
  return {
    key: `${site.key}-${def.slug}`,
    site_id: site.id,
    site_key: site.key,
    site_name: site.name,
    source_id: site.config_source_id,
    source_name: source?.name ?? '配置源',
    title: def.title,
    year: def.year,
    cover_url: coverUrl(site.id, def),
    backdrop_url: backdropUrl(site.id, def),
    category: def.category,
    category_id: def.categoryId,
    remarks: def.remarks,
    area: def.area,
    lang: def.lang,
    actor: def.actor,
    director: def.director,
    description: descriptionOf(def),
    alt_sources: [],
  };
}

function withAlt(item: MediaItem): MediaItem {
  const cur = state.sites.find((s) => s.id === item.site_id);
  if (!cur) return item;
  const prefix = `${cur.key}-`;
  if (!item.key.startsWith(prefix)) return item;
  const def = DEF_BY_SLUG.get(item.key.slice(prefix.length));
  if (!def) return item;
  const alt: SiteRef[] = [];
  for (const s of state.sites) {
    if (s.id === cur.id || s.config_source_id !== cur.config_source_id || !s.enabled || !s.available) continue;
    const src = state.sources.find((x) => x.id === s.config_source_id);
    alt.push({
      source_id: s.config_source_id,
      source_name: src?.name ?? '配置源',
      site_id: s.id,
      site_name: s.name,
      item_key: `${s.key}-${def.slug}`,
    });
  }
  return alt.length ? { ...item, alt_sources: alt } : item;
}

function findDef(site: SiteState, itemKey: string): MockItemDef | undefined {
  const prefix = `${site.key}-`;
  if (!itemKey.startsWith(prefix)) return undefined;
  const rest = itemKey.slice(prefix.length);
  // Item keys are `siteKey-slug`; slug never contains a dash, so this is exact.
  if (rest.includes('-')) return undefined;
  return DEF_BY_SLUG.get(rest);
}

function buildLines(site: SiteState, def: MockItemDef): PlayLine[] {
  const lineDefs = [
    { name: '线路 A · 高清', tag: 'a' },
    { name: '线路 B · 备用', tag: 'b' },
  ];
  const count = Math.max(1, def.episodes);
  return lineDefs.map((ld, li) => {
    const episodes: Episode[] = [];
    for (let ei = 0; ei < count; ei++) {
      episodes.push({
        name: episodeName(def, ei),
        url: `mock://stream/${site.id}/${def.slug}/${ld.tag}/${li}/${ei}.m3u8`,
      });
    }
    return { name: ld.name, episodes };
  });
}

// ---------------------------------------------------------------------------
// Config sources & sites
// ---------------------------------------------------------------------------

function findSource(id: number): SourceState | undefined {
  return state.sources.find((s) => s.id === id);
}

function sourceSites(sourceId: number): SiteState[] {
  return state.sites.filter((s) => s.config_source_id === sourceId).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

function sourceView(s: SourceState): ConfigSourceView {
  const sites = sourceSites(s.id);
  return {
    id: s.id,
    name: s.name,
    source_type: s.source_type,
    location: s.location,
    enabled: s.enabled,
    sort_order: s.sort_order,
    parse_status: s.parse_status,
    parse_error: s.parse_error,
    site_count: sites.length,
    unavailable_site_count: sites.filter((x) => !x.available).length,
    last_refresh_at: s.last_refresh_at,
    tls_risk_acknowledged: s.tls_risk_acknowledged,
    created_at: s.created_at,
    live_count: 0,
  };
}

function siteView(s: SiteState): SiteView {
  return { ...s };
}

function rawJsonFor(s: SourceState): string {
  const sites = sourceSites(s.id).map((x) => ({
    key: x.key,
    name: x.name,
    type: x.api_type,
    api: x.api_url,
    searchable: x.searchable,
    filterable: x.filterable,
    ...(x.android_only_fields_ignored
      ? { flags: ['requires_android_fields'], note: '接口依赖 Android 专有字段，桌面端已忽略' }
      : {}),
  }));
  return JSON.stringify({ source: s.name, location: s.location, sites }, null, 2);
}

function hostOf(url: string): string {
  const m = /^[a-z]+:\/\/([^/:?#]+)/i.exec(url.trim());
  return m ? m[1] : '';
}

function fileBase(p: string): string {
  const seg = p.split(/[\\/]/).filter(Boolean).pop() ?? '';
  return seg.replace(/\.[a-z0-9]+$/i, '');
}

function emitConfigChanged(): void {
  const activeId = num(state.settings.active_source_id, 0);
  const src = state.sources.find((s) => s.id === activeId && s.enabled);
  const enabledSites = src ? sourceSites(src.id).filter((s) => s.enabled) : [];
  const payload: ConfigChangedEvent = {
    active_config_source_id: src ? src.id : 0,
    site_count: enabledSites.length,
    unavailable_site_count: enabledSites.filter((s) => !s.available).length,
  };
  emit('config:changed', payload);
}

function listConfigSources(): ConfigSourceView[] {
  return state.sources
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map(sourceView);
}

function createSitesForSource(srcId: number): SiteState[] {
  const defs: Array<{
    suffix: string;
    name: string;
    apiType: number;
    searchable: boolean;
    filterable: boolean;
    available: boolean;
    reason: string | null;
    android: boolean;
    enabled: boolean;
  }> = [
    {
      suffix: 'alpha',
      name: '星港片库',
      apiType: 1,
      searchable: true,
      filterable: true,
      available: true,
      reason: null,
      android: false,
      enabled: true,
    },
    {
      suffix: 'beta',
      name: '云帆影视',
      apiType: 1,
      searchable: true,
      filterable: false,
      available: true,
      reason: null,
      android: false,
      enabled: true,
    },
    {
      suffix: 'legacy',
      name: '旧港资源',
      apiType: 0,
      searchable: false,
      filterable: false,
      available: false,
      reason: '接口依赖 Android 专有字段，桌面端已忽略',
      android: true,
      enabled: false,
    },
  ];
  const created: SiteState[] = [];
  defs.forEach((d, i) => {
    const site: SiteState = {
      id: nextId(),
      config_source_id: srcId,
      key: `${d.suffix}-${srcId}`,
      name: d.name,
      category_type: 'vod',
      api_url: `https://mock.invalid/api/${srcId}/${d.suffix}`,
      api_type: d.apiType,
      searchable: d.searchable,
      filterable: d.filterable,
      headers_json: '{}',
      android_only_fields_ignored: d.android,
      available: d.available,
      unavailable_reason: d.reason,
      enabled: d.enabled,
      sort_order: i,
    };
    state.sites.push(site);
    created.push(site);
  });
  return created;
}

function importResultFor(src: SourceState, failures: ConfigSourceImportResult['failures'] = []): ConfigSourceImportResult {
  const sites = sourceSites(src.id);
  const view = sourceView(src);
  return {
    config_source: view,
    sites: sites.map(siteView),
    failures,
    site_count: view.site_count,
    unavailable_site_count: view.unavailable_site_count,
    live_count: view.live_count,
  };
}

function defaultConfigName(sourceType: string, location: string): string {
  if (sourceType === 'url') {
    const host = hostOf(location);
    return host ? `订阅 · ${host}` : '订阅配置';
  }
  const base = fileBase(location);
  return base ? `本地 · ${base}` : '本地配置';
}

function uniqueSourceName(base: string, explicit: boolean): string {
  const trimmed = base.trim().slice(0, 80) || '未命名配置源';
  if (explicit) {
    if (state.sources.some((s) => s.name === trimmed)) {
      throw new SleetError(1005, `已存在名为「${trimmed}」的配置源，请换一个名称。`);
    }
    return trimmed;
  }
  let name = trimmed;
  let n = 2;
  while (state.sources.some((s) => s.name === name)) {
    name = `${trimmed} (${n})`;
    n += 1;
  }
  return name;
}

function emitProgress(configSourceId: number, phase: string, percent: number, requestId: string | null): void {
  const payload: ImportProgressEvent = { config_source_id: configSourceId, phase, percent, request_id: requestId };
  emit('config:import-progress', payload);
}

async function importConfig(args: Args): Promise<ConfigSourceImportResult> {
  const sourceType = str(args.sourceType, 'url') === 'local' ? 'local' : 'url';
  const location = str(args.location).trim();
  const rid = str(args.requestId) || null;
  if (!location) {
    throw new SleetError(1001, sourceType === 'url' ? '请输入订阅地址。' : '请选择本地配置文件。');
  }
  if (sourceType === 'url') {
    if (!/^https?:\/\//i.test(location)) {
      throw new SleetError(1002, '订阅地址需以 http:// 或 https:// 开头。');
    }
    if (/^http:\/\//i.test(location) && !bool(args.tlsRiskAcknowledged)) {
      throw new SleetError(1003, '该地址使用未加密的 HTTP 连接，请勾选确认风险后再导入。');
    }
  }
  const explicitName = str(args.name).trim();
  const name = uniqueSourceName(explicitName || defaultConfigName(sourceType, location), Boolean(explicitName));
  const willFail = /bad-config|invalid-config/i.test(location);
  const progressId = nextId();

  emitProgress(progressId, 'fetch', 20, rid);
  await sleep(180);
  if (willFail) {
    throw new SleetError(1004, sourceType === 'url' ? '无法获取配置内容，请检查地址是否正确或稍后重试。' : '配置文件不是有效的配置格式，请检查后重试。');
  }
  emitProgress(progressId, 'fetch', 65, rid);
  await sleep(220);
  emitProgress(progressId, 'parse', 82, rid);
  await sleep(200);

  const now = nowSec();
  const src: SourceState = {
    id: progressId,
    name,
    source_type: sourceType,
    location,
    enabled: true,
    sort_order: state.sources.length ? Math.max(...state.sources.map((s) => s.sort_order)) + 10 : 0,
    parse_status: 'ok',
    parse_error: null,
    last_refresh_at: now,
    tls_risk_acknowledged: sourceType === 'url' ? bool(args.tlsRiskAcknowledged) : false,
    created_at: now,
  };
  state.sources.push(src);
  createSitesForSource(src.id);
  // Make the first imported source active automatically.
  if (!num(state.settings.active_source_id, 0) || !state.sources.some((s) => s.id === num(state.settings.active_source_id, 0) && s.enabled)) {
    state.settings.active_source_id = src.id;
  }
  save();
  emitProgress(src.id, 'done', 100, rid);
  emitConfigChanged();
  return importResultFor(src);
}

async function refreshConfig(args: Args): Promise<ConfigSourceImportResult> {
  const src = findSource(num(args.id, 0));
  if (!src) throw new SleetError(1004, '配置源不存在或已被删除。');
  const rid = str(args.requestId) || null;
  emitProgress(src.id, 'fetch', 15, rid);
  await sleep(200);
  emitProgress(src.id, 'fetch', 60, rid);
  await sleep(240);
  emitProgress(src.id, 'parse', 85, rid);
  await sleep(180);
  if (/bad-config|invalid-config/i.test(src.location)) {
    src.parse_status = 'failed';
    src.parse_error = '配置内容无法解析，请检查配置源地址或文件。';
  } else {
    src.parse_status = 'ok';
    src.parse_error = null;
    src.last_refresh_at = nowSec();
  }
  save();
  emitProgress(src.id, 'done', 100, rid);
  emitConfigChanged();
  return importResultFor(src);
}

function updateConfig(args: Args): ConfigSourceView {
  const src = findSource(num(args.id, 0));
  if (!src) throw new SleetError(1004, '配置源不存在或已被删除。');
  if (args.name !== undefined && args.name !== null) {
    const name = str(args.name).trim();
    if (!name) throw new SleetError(1001, '配置源名称不能为空。');
    if (name.length > 80) throw new SleetError(1001, '配置源名称不能超过 80 个字符。');
    if (state.sources.some((s) => s.id !== src.id && s.name === name)) {
      throw new SleetError(1005, `已存在名为「${name}」的配置源，请换一个名称。`);
    }
    src.name = name;
  }
  if (args.enabled !== undefined && args.enabled !== null) {
    src.enabled = bool(args.enabled);
  }
  if (args.sortOrder !== undefined && args.sortOrder !== null) {
    src.sort_order = Math.floor(num(args.sortOrder, src.sort_order));
  }
  if (args.tlsRiskAcknowledged !== undefined && args.tlsRiskAcknowledged !== null) {
    src.tls_risk_acknowledged = bool(args.tlsRiskAcknowledged);
  }
  save();
  emitConfigChanged();
  return sourceView(src);
}

function deleteConfig(args: Args): { next_active_id: number } {
  const id = num(args.id, 0);
  const idx = state.sources.findIndex((s) => s.id === id);
  if (idx < 0) throw new SleetError(1004, '配置源不存在或已被删除。');
  state.sources.splice(idx, 1);
  const removedSiteIds = new Set(state.sites.filter((s) => s.config_source_id === id).map((s) => s.id));
  state.sites = state.sites.filter((s) => s.config_source_id !== id);
  // Keep history & favorites but mark them unavailable when their site is gone.
  for (const h of state.history) {
    if (removedSiteIds.has(h.item.site_id)) h.available = false;
  }
  for (const f of state.favorites) {
    if (f.target_type === 'vod' && removedSiteIds.has(f.site_id)) {
      f.extra_json = '{"orphaned":true}';
    }
  }
  const next = state.sources
    .filter((s) => s.enabled)
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)[0];
  const nextActive = next ? next.id : 0;
  if (num(state.settings.active_source_id, 0) === id || !state.sources.some((s) => s.id === num(state.settings.active_source_id, 0) && s.enabled)) {
    state.settings.active_source_id = nextActive;
    const firstSite = next ? sourceSites(next.id).find((s) => s.enabled) : undefined;
    if (num(state.settings.active_site_id, 0) === 0 || removedSiteIds.has(num(state.settings.active_site_id, 0))) {
      state.settings.active_site_id = firstSite ? firstSite.id : 0;
    }
  }
  save();
  emitConfigChanged();
  return { next_active_id: nextActive };
}

function listSites(args: Args): SiteView[] {
  const hasSource = args.configSourceId !== undefined && args.configSourceId !== null;
  const sourceId = num(args.configSourceId, 0);
  const includeDisabled = bool(args.includeDisabled);
  return state.sites
    .filter((s) => (!hasSource || s.config_source_id === sourceId) && (includeDisabled || s.enabled))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map(siteView);
}

function updateSite(args: Args): SiteView {
  const site = state.sites.find((s) => s.id === num(args.id, 0));
  if (!site) throw new SleetError(3001, '站点不存在或已被移除。');
  if (args.enabled !== undefined && args.enabled !== null) site.enabled = bool(args.enabled);
  if (args.sortOrder !== undefined && args.sortOrder !== null) site.sort_order = Math.floor(num(args.sortOrder, site.sort_order));
  save();
  emitConfigChanged();
  return siteView(site);
}

async function probeSite(args: Args): Promise<{ available: boolean; reason?: string; latency_ms?: number }> {
  const site = state.sites.find((s) => s.id === num(args.id, 0));
  if (!site) throw new SleetError(3001, '站点不存在或已被移除。');
  if (!site.available && site.android_only_fields_ignored) {
    return { available: false, reason: site.unavailable_reason || 'Android 专有扩展不可用', latency_ms: 0 };
  }
  await sleep(260 + (site.id % 5) * 60);
  if (/unreachable/i.test(site.key)) {
    site.available = false;
    site.unavailable_reason = '接口响应超时';
    save();
    return { available: false, reason: '接口响应超时', latency_ms: 0 };
  }
  const latency = 120 + ((site.id * 53) % 280);
  if (!site.available) {
    site.available = true;
    site.unavailable_reason = null;
    save();
  }
  return { available: true, latency_ms: latency };
}

// ---------------------------------------------------------------------------
// Catalog commands
// ---------------------------------------------------------------------------

function requireSite(siteId: number): SiteState {
  const site = state.sites.find((s) => s.id === siteId);
  if (!site) throw new SleetError(3001, '站点不存在或已被移除。');
  if (site.android_only_fields_ignored && !site.available) {
    throw new SleetError(3004, site.unavailable_reason || '该站点依赖 Android 专有字段，桌面端暂不可用。');
  }
  if (!site.enabled) throw new SleetError(3003, '站点已停用，可在「配置源」中重新启用。');
  if (!site.available) throw new SleetError(3004, site.unavailable_reason || '站点当前不可用，请稍后重试。');
  return site;
}

function catalogList(args: Args): Page<MediaItem> {
  const site = requireSite(num(args.siteId, 0));
  const categoryId = str(args.categoryId).trim();
  const defs = categoryId ? ITEM_DEFS.filter((d) => d.categoryId === categoryId) : ITEM_DEFS;
  const items = defs.map((def) => withAlt(buildItem(site, def)));
  return paginate(items, args.page, args.pageSize, 20, 60);
}

function vodDetail(args: Args): Detail {
  const site = requireSite(num(args.siteId, 0));
  const def = findDef(site, str(args.itemKey));
  if (!def) throw new SleetError(3001, '影片不存在或已下架。');
  return {
    item: withAlt(buildItem(site, def)),
    description: descriptionOf(def),
    lines: buildLines(site, def),
  };
}

function scoreTitle(title: string, kw: string): number {
  const t = title.toLowerCase();
  if (t === kw) return 0;
  if (t.startsWith(kw)) return 1;
  if (t.includes(kw)) return 2;
  return 3;
}

function searchDefs(keyword: string): MockItemDef[] {
  const kw = keyword.trim().toLowerCase();
  if (!kw) return [];
  const hits = ITEM_DEFS.filter((d) =>
    [d.title, d.actor, d.director, d.category, d.area, d.tagline, d.year, d.remarks].some((f) =>
      f.toLowerCase().includes(kw),
    ),
  );
  return hits.sort((a, b) => scoreTitle(a.title, kw) - scoreTitle(b.title, kw) || a.title.localeCompare(b.title, 'zh-CN'));
}

interface SearchSiteResult {
  site: SiteState;
  status: string;
  items: MediaItem[];
  duration_ms: number;
}

interface SearchJob {
  requestId: string;
  keyword: string;
  matched: MockItemDef[];
  page: number;
  pageSize: number;
  startedAt: number;
  cancelled: boolean;
  total: number;
  done: number;
  pending: Set<number>;
  siteById: Map<number, SiteState>;
  timers: Map<number, number>;
  results: SearchSiteResult[];
  resolve: (r: SearchResult) => void;
}

const searchJobs = new Map<string, SearchJob>();

function startSearch(args: Args): Promise<SearchResult> {
  const keyword = str(args.keyword).trim();
  if (!keyword) throw new SleetError(3001, '请输入搜索关键词。');
  const siteKey = str(args.siteKey).trim();
  const requestId = str(args.requestId) || `search-${Date.now().toString(36)}`;
  const page = Math.max(1, Math.floor(num(args.page, 1)));
  const pageSize = clampInt(num(args.pageSize, 20), 1, 60, 20);
  const matched = searchDefs(keyword);
  let sites = state.sites.filter((s) => s.enabled && s.available && !s.android_only_fields_ignored && s.searchable);
  if (siteKey) sites = sites.filter((s) => s.key === siteKey);
  sites = sites.slice().sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  if (sites.length === 0) {
    return Promise.resolve({
      items: [],
      site_status: [],
      total_raw: 0,
      total_deduped: 0,
      success_site_count: 0,
      failed_site_count: 0,
      cancelled: false,
    });
  }
  return new Promise<SearchResult>((resolve) => {
    const job: SearchJob = {
      requestId,
      keyword,
      matched,
      page,
      pageSize,
      startedAt: Date.now(),
      cancelled: false,
      total: sites.length,
      done: 0,
      pending: new Set(sites.map((s) => s.id)),
      siteById: new Map(sites.map((s) => [s.id, s])),
      timers: new Map(),
      results: [],
      resolve,
    };
    searchJobs.set(requestId, job);
    sites.forEach((site, idx) => {
      const delay = 260 + idx * 240 + (site.id % 5) * 50;
      const timer = window.setTimeout(() => finishSearchSite(job, site, 'success'), delay);
      job.timers.set(site.id, timer);
    });
  });
}

function finishSearchSite(job: SearchJob, site: SiteState, status: 'success' | 'cancelled'): void {
  if (!job.pending.has(site.id)) return;
  job.pending.delete(site.id);
  const timer = job.timers.get(site.id);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    job.timers.delete(site.id);
  }
  job.done += 1;
  const items = status === 'success' ? job.matched.map((def) => withAlt(buildItem(site, def))) : [];
  const duration_ms = status === 'success' ? Math.max(90, Date.now() - job.startedAt) : 0;
  job.results.push({ site, status, items, duration_ms });
  const chunk: SearchChunkEvent = {
    request_id: job.requestId,
    site_key: site.key,
    site_name: site.name,
    status,
    count: items.length,
    done: job.done,
    total: job.total,
  };
  emit('catalog:search-chunk', chunk);
  if (job.done >= job.total) finalizeSearch(job);
}

function finalizeSearch(job: SearchJob): void {
  searchJobs.delete(job.requestId);
  const kw = job.keyword.toLowerCase();
  const sortedResults = job.results
    .slice()
    .sort((a, b) => a.site.sort_order - b.site.sort_order || a.site.id - b.site.id);

  const statusList: SiteSearchStatus[] = sortedResults.map((r) => {
    const src = state.sources.find((s) => s.id === r.site.config_source_id);
    return {
      site_id: r.site.id,
      site_key: r.site.key,
      site_name: r.site.name,
      source_id: r.site.config_source_id,
      source_name: src?.name ?? '配置源',
      status: r.status,
      count: r.items.length,
      duration_ms: r.duration_ms,
      message: null,
    };
  });

  const total_raw = sortedResults.reduce((n, r) => n + r.items.length, 0);
  const merged: MediaItem[] = [];
  const seen = new Map<string, number>();
  for (const r of sortedResults) {
    if (r.status !== 'success') continue;
    const src = state.sources.find((s) => s.id === r.site.config_source_id);
    for (const raw of r.items) {
      const item: MediaItem = { ...raw, alt_sources: [...(raw.alt_sources ?? [])] };
      const dk = `${item.title.trim().toLowerCase()}\u0001${item.year.trim()}`;
      const pos = seen.get(dk);
      if (pos !== undefined) {
        const existing = merged[pos];
        if (
          existing.site_id !== r.site.id &&
          !existing.alt_sources.some((s) => s.site_id === r.site.id && s.item_key === item.key) &&
          existing.alt_sources.length < 8
        ) {
          existing.alt_sources.push({
            source_id: r.site.config_source_id,
            source_name: src?.name ?? '配置源',
            site_id: r.site.id,
            site_name: r.site.name,
            item_key: item.key,
          });
        }
      } else {
        seen.set(dk, merged.length);
        merged.push(item);
      }
    }
  }
  merged.sort(
    (a, b) => scoreTitle(a.title, kw) - scoreTitle(b.title, kw) || a.title.localeCompare(b.title, 'zh-CN'),
  );
  const start = (job.page - 1) * job.pageSize;
  const items = merged.slice(start, start + job.pageSize);
  const success = statusList.filter((s) => s.status === 'success').length;
  const failed = statusList.filter((s) => s.status !== 'success' && s.status !== 'cancelled').length;

  job.resolve({
    items,
    site_status: statusList,
    total_raw,
    total_deduped: merged.length,
    success_site_count: success,
    failed_site_count: failed,
    cancelled: job.cancelled,
  });
}

function cancelSearch(requestId: string): void {
  const job = searchJobs.get(requestId);
  if (!job) return;
  job.cancelled = true;
  for (const site of Array.from(job.siteById.values())) {
    if (job.pending.has(site.id)) finishSearchSite(job, site, 'cancelled');
  }
}

// ---------------------------------------------------------------------------
// Playback, progress, history, favorites
// ---------------------------------------------------------------------------

function playResolve(args: Args): PlayResolveResult {
  const site = state.sites.find((s) => s.id === num(args.siteId, 0));
  if (!site) throw new SleetError(3001, '站点不存在或已被移除。');
  const def = findDef(site, str(args.itemKey));
  if (!def) throw new SleetError(3001, '影片不存在或已下架。');
  const lines = buildLines(site, def);
  const lineIndex = clampInt(num(args.lineIndex, 0), 0, lines.length - 1, 0);
  const line = lines[lineIndex];
  const episodeIndex = clampInt(num(args.episodeIndex, 0), 0, line.episodes.length - 1, 0);
  const ep = line.episodes[episodeIndex];
  const sid = `mock-session-${nextId()}`;
  return {
    url: ep.url,
    proxy_url: `http://127.0.0.1:9/mock-proxy/${sid}`,
    kind: 'mock',
    session_id: sid,
    line_index: lineIndex,
    line_name: line.name,
    episode_index: episodeIndex,
    episode_name: ep.name,
    line_count: lines.length,
    episode_count: line.episodes.length,
  };
}

function saveProgress(args: Args): Record<string, never> {
  const raw = args.item as MediaItem | undefined;
  if (!raw || typeof raw !== 'object' || !raw.key) return {};
  const pos = Math.max(0, num(args.positionSec, 0));
  const dur = Math.max(0, num(args.durationSec, 0));
  const finished = dur > 0 && pos / dur >= 0.95;
  const item = withAlt(raw);
  const existingIdx = state.history.findIndex((h) => h.item.site_id === item.site_id && h.item.key === item.key);
  const prev = existingIdx >= 0 ? state.history[existingIdx] : undefined;
  const record: WatchHistory = {
    id: prev?.id ?? nextId(),
    item,
    line_index: Math.max(0, Math.floor(num(args.lineIndex, 0))),
    line_name: str(args.lineName),
    episode_index: Math.max(0, Math.floor(num(args.episodeIndex, 0))),
    episode_name: str(args.episodeName),
    url: str(args.url),
    position_sec: pos,
    duration_sec: dur,
    status: finished ? 'finished' : 'watching',
    updated_at: nowSec(),
    available: true,
  };
  if (existingIdx >= 0) state.history[existingIdx] = record;
  else state.history.push(record);
  save();
  return {};
}

function historyList(args: Args): Page<WatchHistory> {
  const all = state.history
    .slice()
    .sort((a, b) => b.updated_at - a.updated_at || b.id - a.id)
    .map((h) => ({ ...h, available: state.sites.some((s) => s.id === h.item.site_id) ? h.available : false }));
  return paginate(all, args.page, args.pageSize, 20, 500);
}

function historyDelete(args: Args): { removed: number } {
  const id = num(args.id, 0);
  const before = state.history.length;
  state.history = state.history.filter((h) => h.id !== id);
  save();
  return { removed: before - state.history.length };
}

function historyClear(args: Args): { removed: number } {
  if (!bool(args.confirm)) throw new SleetError(4001, '清空观看历史需要确认。');
  const removed = state.history.length;
  state.history = [];
  save();
  return { removed };
}

function favoriteList(args: Args): Page<Favorite> {
  const tt = str(args.targetType).trim();
  const all = state.favorites
    .filter((f) => !tt || f.target_type === tt)
    .sort((a, b) => b.created_at - a.created_at || b.id - a.id);
  return paginate(all, args.page, args.pageSize, 60, 200);
}

function favoriteToggle(args: Args): { favorited: boolean; favorite?: Favorite } {
  const targetType = str(args.targetType, 'vod') === 'live' ? 'live' : 'vod';
  const itemKey = str(args.itemKey).trim();
  if (!itemKey) throw new SleetError(4001, '缺少条目标识。');
  const siteId = Math.max(0, Math.floor(num(args.siteId, 0)));
  const idx = state.favorites.findIndex(
    (f) =>
      f.target_type === targetType &&
      f.item_key === itemKey &&
      (targetType === 'live' || siteId === 0 || f.site_id === siteId),
  );
  if (idx >= 0) {
    state.favorites.splice(idx, 1);
    save();
    return { favorited: false };
  }
  const fav: Favorite = {
    id: nextId(),
    target_type: targetType,
    source_id: Math.max(0, Math.floor(num(args.sourceId, 0))),
    site_id: siteId,
    site_key: str(args.siteKey),
    item_key: itemKey,
    title: str(args.title),
    cover_url: str(args.coverUrl),
    subtitle: str(args.subtitle),
    extra_json: str(args.extraJson) || '{}',
    created_at: nowSec(),
  };
  state.favorites.push(fav);
  save();
  return { favorited: true, favorite: fav };
}

// ---------------------------------------------------------------------------
// Live TV
// ---------------------------------------------------------------------------

const LIVE_LINEUP: Array<{ group: string; channels: string[] }> = [
  { group: '新闻资讯', channels: ['晨间新闻', '环球视线', '财经早班车', '深度对话'] },
  { group: '体育竞技', channels: ['体育频道', '足球之夜', '篮球公园', '极限运动'] },
  { group: '影视剧场', channels: ['经典影院', '午夜剧场', '家庭剧场', '动漫剧场'] },
  { group: '少儿科教', channels: ['少儿频道', '探索发现', '自然密码', '科学实验室'] },
  { group: '音乐生活', channels: ['音乐现场', '美食地图', '旅行日记', '时尚前沿'] },
];

function defaultLiveEntries(): Array<{ name: string; group: string }> {
  const out: Array<{ name: string; group: string }> = [];
  for (const g of LIVE_LINEUP) {
    for (const name of g.channels) out.push({ name, group: g.group });
  }
  return out;
}

function parsePlaylistText(text: string): Array<{ name: string; group: string }> {
  const out: Array<{ name: string; group: string }> = [];
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  let pending: { name: string; group: string } | null = null;
  for (const line of lines) {
    if (line.startsWith('#EXTINF')) {
      const groupMatch = /group-title="([^"]*)"/i.exec(line);
      const group = (groupMatch?.[1] || '').trim() || '未分组';
      const comma = line.lastIndexOf(',');
      const name = (comma >= 0 ? line.slice(comma + 1) : '').trim() || '未命名频道';
      pending = { name, group };
    } else if (line.startsWith('#')) {
      continue;
    } else if (pending) {
      // The stream URL is intentionally discarded in preview mode.
      out.push(pending);
      pending = null;
    }
  }
  return out;
}

function liveChannelView(ch: LiveChannelState): LiveChannel {
  const g = state.liveGroups.find((x) => x.id === ch.group_id);
  return {
    id: ch.id,
    live_source_id: ch.live_source_id,
    group_id: ch.group_id,
    group_name: g?.name ?? '',
    name: ch.name,
    stream_url: ch.stream_url,
    tvg_id: ch.tvg_id,
    logo: ch.logo,
  };
}

function liveSourceView(s: LiveSourceState): LiveSourceView {
  return {
    id: s.id,
    name: s.name,
    source_type: s.source_type,
    location: s.location,
    enabled: s.enabled,
    group_count: state.liveGroups.filter((g) => g.live_source_id === s.id).length,
    channel_count: state.liveChannels.filter((c) => c.live_source_id === s.id).length,
    created_at: s.created_at,
  };
}

function uniqueLiveName(base: string): string {
  const trimmed = base.trim().slice(0, 60) || '直播源';
  let name = trimmed;
  let n = 2;
  while (state.liveSources.some((s) => s.name === name)) {
    name = `${trimmed} (${n})`;
    n += 1;
  }
  return name;
}

function listLiveSources(): LiveSourceView[] {
  return state.liveSources
    .slice()
    .sort((a, b) => a.created_at - b.created_at || a.id - b.id)
    .map(liveSourceView);
}

async function importLiveSource(args: Args): Promise<LiveImportResult> {
  const rawType = str(args.sourceType, 'text');
  const sourceType = rawType === 'url' || rawType === 'local' ? rawType : 'text';
  const location = str(args.location).trim();
  const content = str(args.content);
  if (sourceType === 'url') {
    if (!/^https?:\/\//i.test(location)) throw new SleetError(6001, '直播源地址需以 http:// 或 https:// 开头。');
    if (/invalid|bad/i.test(location)) throw new SleetError(6001, '无法获取直播源内容，请检查地址是否正确。');
  } else if (sourceType === 'local') {
    if (!location) throw new SleetError(6001, '请选择本地直播源文件。');
    if (/invalid|bad/i.test(location)) throw new SleetError(6001, '无法读取直播源文件，请确认文件存在且格式正确。');
  } else if (!content.trim()) {
    throw new SleetError(6001, '请粘贴直播源内容。');
  }
  await sleep(320);

  let entries: Array<{ name: string; group: string }>;
  if (sourceType === 'text') {
    const parsed = parsePlaylistText(content);
    if (parsed.length > 0) entries = parsed;
    else if (content.includes('#EXTINF')) throw new SleetError(6001, '未识别到有效的直播频道，请检查 M3U 内容。');
    else entries = defaultLiveEntries();
  } else {
    entries = defaultLiveEntries();
  }

  const explicit = str(args.name).trim();
  const base =
    explicit ||
    (sourceType === 'url'
      ? `直播源 · ${hostOf(location) || '订阅'}`
      : sourceType === 'local'
        ? `直播源 · ${fileBase(location) || '本地文件'}`
        : '粘贴的直播源');
  const name = uniqueLiveName(base);

  const sourceId = nextId();
  const src: LiveSourceState = {
    id: sourceId,
    name,
    source_type: sourceType,
    location: sourceType === 'text' ? '' : location,
    enabled: true,
    created_at: nowSec(),
  };
  state.liveSources.push(src);

  const groupIds = new Map<string, number>();
  const groupOrder: number[] = [];
  let sort = 0;
  for (const e of entries) {
    const groupName = (e.group || '').trim() || '未分组';
    let gid = groupIds.get(groupName);
    if (gid === undefined) {
      gid = nextId();
      groupIds.set(groupName, gid);
      state.liveGroups.push({ id: gid, live_source_id: sourceId, name: groupName, sort: groupOrder.length });
      groupOrder.push(gid);
    }
    const cid = nextId();
    const cname = e.name.trim() || '未命名频道';
    state.liveChannels.push({
      id: cid,
      live_source_id: sourceId,
      group_id: gid,
      name: cname,
      stream_url: `mock://live/${cid}.m3u8`,
      tvg_id: `mock-${cid}`,
      logo: `https://mock.invalid/logo/${cid}?n=${encodeURIComponent(cname)}`,
      sort: sort++,
    });
  }
  save();
  return {
    live_source_id: sourceId,
    name,
    group_count: groupOrder.length,
    channel_count: entries.length,
    skipped: 0,
  };
}

function deleteLiveSource(args: Args): { removed: number } {
  const id = num(args.id, 0);
  const idx = state.liveSources.findIndex((s) => s.id === id);
  if (idx < 0) return { removed: 0 };
  const chIds = new Set(state.liveChannels.filter((c) => c.live_source_id === id).map((c) => c.id));
  state.liveSources.splice(idx, 1);
  state.liveGroups = state.liveGroups.filter((g) => g.live_source_id !== id);
  state.liveChannels = state.liveChannels.filter((c) => c.live_source_id !== id);
  state.favorites = state.favorites.filter((f) => {
    if (f.target_type !== 'live') return true;
    const extra = parseJsonSafe<{ channel_id?: number; live_source_id?: number }>(f.extra_json || '{}', {});
    if (extra.live_source_id === id) return false;
    if (extra.channel_id !== undefined && chIds.has(Number(extra.channel_id))) return false;
    return true;
  });
  save();
  return { removed: 1 };
}

function updateLiveSource(args: Args): LiveSourceView {
  const src = state.liveSources.find((s) => s.id === num(args.id, 0));
  if (!src) throw new SleetError(6002, '直播源不存在或已被删除。');
  if (args.name !== undefined && args.name !== null) {
    const name = str(args.name).trim();
    if (!name) throw new SleetError(6001, '直播源名称不能为空。');
    if (name.length > 60) throw new SleetError(6001, '直播源名称不能超过 60 个字符。');
    src.name = name;
  }
  if (args.enabled !== undefined && args.enabled !== null) src.enabled = bool(args.enabled);
  save();
  return liveSourceView(src);
}

function listLiveGroups(liveSourceId: number): LiveGroup[] {
  if (!state.liveSources.some((s) => s.id === liveSourceId)) return [];
  return state.liveGroups
    .filter((g) => g.live_source_id === liveSourceId)
    .sort((a, b) => a.sort - b.sort || a.id - b.id)
    .map((g) => ({
      id: g.id,
      live_source_id: g.live_source_id,
      name: g.name,
      channel_count: state.liveChannels.filter((c) => c.group_id === g.id).length,
    }));
}

function listLiveChannels(args: Args): Page<LiveChannel> {
  const liveSourceId = num(args.liveSourceId, 0);
  const src = state.liveSources.find((s) => s.id === liveSourceId);
  if (!src) throw new SleetError(6002, '直播源不存在或已被删除。');
  const groupId = num(args.groupId, 0);
  const kw = str(args.keyword).trim().toLowerCase();
  let chs = state.liveChannels.filter((c) => c.live_source_id === liveSourceId);
  if (groupId > 0) chs = chs.filter((c) => c.group_id === groupId);
  let views = chs.sort((a, b) => a.sort - b.sort || a.id - b.id).map(liveChannelView);
  if (kw) {
    views = views.filter(
      (v) => v.name.toLowerCase().includes(kw) || v.group_name.toLowerCase().includes(kw),
    );
  }
  return paginate(views, args.page, args.pageSize, 200, 500);
}

function switchLiveChannel(args: Args): LivePlayback {
  const channelId = num(args.channelId, 0);
  const mode = str(args.mode, 'select');
  const cur = state.liveChannels.find((c) => c.id === channelId);
  if (!cur) throw new SleetError(6002, '频道不存在或已下线。');
  let target = cur;
  if (mode === 'up' || mode === 'down') {
    const list = state.liveChannels
      .filter((c) => c.live_source_id === cur.live_source_id)
      .sort((a, b) => a.sort - b.sort || a.id - b.id);
    const idx = list.findIndex((c) => c.id === cur.id);
    if (idx >= 0 && list.length > 1) {
      const nextIdx = (idx + (mode === 'up' ? -1 : 1) + list.length) % list.length;
      target = list[nextIdx];
    }
  }
  const channel = liveChannelView(target);
  const sid = `mock-live-${nextId()}`;
  emit('live:channel-changed', { channel_id: target.id, channel });
  return {
    channel,
    url: target.stream_url,
    proxy_url: '',
    kind: 'mock',
    session_id: sid,
  };
}

function diagnoseLive(args: Args): LiveDiagnose {
  const raw = `${str(args.errorCode)} ${str(args.message)}`.toLowerCase();
  if (/timeout|timed|超时/.test(raw)) {
    return {
      reason_type: 'timeout',
      suggestion: '频道响应超时，可能是直播源较慢或网络不稳定，请稍后重试或切换其他频道。',
    };
  }
  if (/404|403|not found|invalid|unsupported|失效/.test(raw)) {
    return {
      reason_type: 'source_invalid',
      suggestion: '该频道的直播地址可能已失效，请刷新直播源或选择其他频道。',
    };
  }
  return {
    reason_type: 'network_error',
    suggestion: '暂时无法播放该频道，请检查网络后重试，或切换到其他频道。',
  };
}

function addLiveFavorite(channelId: number): Favorite {
  const ch = state.liveChannels.find((c) => c.id === channelId);
  if (!ch) throw new SleetError(6002, '频道不存在或已下线。');
  const key = `live:${ch.id}`;
  const existing = state.favorites.find((f) => f.target_type === 'live' && f.item_key === key);
  if (existing) return existing;
  const view = liveChannelView(ch);
  const fav: Favorite = {
    id: nextId(),
    target_type: 'live',
    source_id: 0,
    site_id: 0,
    site_key: '',
    item_key: key,
    title: view.name,
    cover_url: view.logo,
    subtitle: view.group_name,
    extra_json: JSON.stringify({
      channel_id: ch.id,
      live_source_id: ch.live_source_id,
      group: view.group_name,
      stream_url: ch.stream_url,
      tvg_id: ch.tvg_id,
    }),
    created_at: nowSec(),
  };
  state.favorites.push(fav);
  save();
  return fav;
}

function removeFavorite(id: number): { removed: number } {
  const idx = state.favorites.findIndex((f) => f.id === id);
  if (idx < 0) return { removed: 0 };
  state.favorites.splice(idx, 1);
  save();
  return { removed: 1 };
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function settingsGet(args: Args): { value_json: unknown } {
  const key = str(args.key);
  if (!key) throw new SleetError(4001, '缺少设置项名称。');
  if (Object.prototype.hasOwnProperty.call(state.settings, key)) return { value_json: state.settings[key] };
  if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, key)) return { value_json: DEFAULT_SETTINGS[key] };
  return { value_json: null };
}

function settingsSet(args: Args): Record<string, never> {
  const key = str(args.key);
  if (/tls|insecure|verify|cert/i.test(key)) {
    throw new SleetError(4001, '出于安全考虑，该设置项不可通过通用接口修改。');
  }
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, key)) {
    throw new SleetError(4001, `不支持的设置项：${key || '（空）'}`);
  }
  const v = args.valueJson;
  let value: unknown;
  switch (key) {
    case 'theme':
      if (v !== 'deep' && v !== 'light' && v !== 'system') throw new SleetError(4002, '主题取值不正确。');
      value = v;
      break;
    case 'view_mode':
      if (v !== 'poster' && v !== 'list') throw new SleetError(4002, '视图模式取值不正确。');
      value = v;
      break;
    case 'reduce_motion':
    case 'autoplay':
    case 'resume_prompt':
    case 'perf_mode':
    case 'allow_lan_metadata':
    case 'sidebar_collapsed':
      if (typeof v !== 'boolean') throw new SleetError(4002, '该设置项需要布尔值。');
      value = v;
      break;
    case 'default_ua': {
      if (typeof v !== 'string') throw new SleetError(4002, 'User-Agent 必须是文本。');
      const t = v.trim();
      if (t.length > 512) throw new SleetError(4002, 'User-Agent 不能超过 512 个字符。');
      if (/[\u0000-\u001f\u007f]/.test(t)) throw new SleetError(4002, 'User-Agent 不能包含控制字符。');
      value = t;
      break;
    }
    case 'active_source_id':
    case 'active_site_id': {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || !Number.isInteger(v)) {
        throw new SleetError(4002, '该设置项需要非负整数。');
      }
      value = v;
      break;
    }
    case 'last_page':
      if (typeof v !== 'string') throw new SleetError(4002, 'last_page 必须是文本。');
      value = v.slice(0, 512);
      break;
    default:
      throw new SleetError(4001, '不支持的设置项。');
  }
  state.settings[key] = value;
  save();
  return {};
}

// ---------------------------------------------------------------------------
// Trusted targets
// ---------------------------------------------------------------------------

const CLOUD_METADATA_TARGETS = new Set([
  '169.254.169.254',
  '169.254.170.2',
  '100.100.100.200',
  'fd00:ec2::254',
  'metadata.google.internal',
  'metadata.goog',
  'metadata.azure.internal',
  'instance-data',
]);

const TRUSTED_SCOPES = new Set(['both', 'config_metadata', 'media_playback']);

function isValidIPv4(s: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
  if (!m) return false;
  return m.slice(1).every((part) => Number(part) >= 0 && Number(part) <= 255);
}

function isPrivateIPv4(s: string): boolean {
  if (!isValidIPv4(s)) return false;
  const p = s.split('.').map(Number);
  if (p[0] === 10) return true;
  if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
  if (p[0] === 192 && p[1] === 168) return true;
  return false;
}

function normalizeTrustedTarget(raw: string): string {
  let t = raw.trim().toLowerCase();
  t = t.replace(/^https?:\/\//i, '');
  // Keep CIDR suffixes like 192.168.1.0/24; strip URL paths otherwise.
  const cidrLike = /^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})(?:\/.*)?$/.exec(t);
  if (cidrLike) t = `${cidrLike[1]}/${cidrLike[2]}`;
  else t = t.replace(/\/.*$/, '');
  t = t.replace(/\.$/, '');
  return t;
}

function validateTrustedTarget(raw: string): { target: string; scope: string; note: string } {
  const t = normalizeTrustedTarget(raw);
  if (!t) {
    throw new SleetError(2001, '目标格式不正确，请填写主机名、*.域名、IPv4 或内网 IPv4 网段。');
  }
  if (CLOUD_METADATA_TARGETS.has(t)) {
    throw new SleetError(2002, '云元数据地址始终被拦截，无法加入受信任列表', { target: t });
  }
  // IPv4 CIDR
  const cidr = /^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/.exec(t);
  if (cidr) {
    const base = cidr[1];
    const prefix = Number(cidr[2]);
    if (!isValidIPv4(base) || prefix < 8 || prefix > 32) {
      throw new SleetError(2001, 'IPv4 网段格式不正确，前缀长度需在 8–32 之间。');
    }
    if (!isPrivateIPv4(base)) {
      throw new SleetError(2001, '仅支持内网 IPv4 网段（10.0.0.0/8、172.16.0.0/12、192.168.0.0/16）。');
    }
    return { target: t, scope: '', note: '' };
  }
  // IPv4
  if (/^\d+(?:\.\d+){3}$/.test(t)) {
    if (!isValidIPv4(t)) throw new SleetError(2001, 'IPv4 地址格式不正确。');
    return { target: t, scope: '', note: '' };
  }
  // Wildcard *.domain (single-label suffixes like *.lan are allowed)
  if (t.startsWith('*.')) {
    const rest = t.slice(2);
    if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/.test(rest)) {
      throw new SleetError(2001, '通配域名格式不正确，例如 *.example.com。');
    }
    return { target: t, scope: '', note: '' };
  }
  // Hostname
  if (/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/.test(t) && t.length <= 253) {
    return { target: t, scope: '', note: '' };
  }
  throw new SleetError(2001, '目标格式不正确，请填写主机名、*.域名、IPv4 或内网 IPv4 网段。');
}

function listTrusted(): TrustedTarget[] {
  return state.trusted.slice().sort((a, b) => b.id - a.id).map((t) => ({ ...t }));
}

function addTrusted(args: Args): TrustedTarget {
  const checked = validateTrustedTarget(str(args.target));
  const scopeRaw = str(args.scope, 'both') || 'both';
  if (!TRUSTED_SCOPES.has(scopeRaw)) throw new SleetError(2001, '信任作用域不正确。');
  const note = str(args.note).trim();
  if (note.length > 200) throw new SleetError(2001, '备注不能超过 200 个字符。');
  const existing = state.trusted.find((t) => t.target === checked.target);
  if (existing) {
    existing.scope = scopeRaw;
    existing.note = note;
    state.trusted = state.trusted.filter((t) => t.target !== checked.target || t.id === existing.id);
    save();
    return { ...existing };
  }
  const target: TrustedTarget = {
    id: nextId(),
    target: checked.target,
    scope: scopeRaw,
    note,
    created_at: nowSec(),
  };
  state.trusted.push(target);
  save();
  return { ...target };
}

function removeTrusted(args: Args): { removed: number } {
  const id = num(args.id, 0);
  const before = state.trusted.length;
  state.trusted = state.trusted.filter((t) => t.id !== id);
  save();
  return { removed: before - state.trusted.length };
}

// ---------------------------------------------------------------------------
// External players
// ---------------------------------------------------------------------------

function normalizePlayer(p: ExternalPlayerProfile): ExternalPlayerProfile {
  if (!p.is_builtin) {
    return { ...p, detected: Boolean(p.executable_path), resolved_path: p.executable_path || '' };
  }
  if (p.preset_key === 'system') return { ...p, detected: true, resolved_path: '' };
  if (p.executable_path) return { ...p, detected: true, resolved_path: p.executable_path };
  if (p.preset_key === 'potplayer') {
    return { ...p, detected: true, resolved_path: MOCK_POTPLAYER_PATH };
  }
  return { ...p, detected: false, resolved_path: '' };
}

function listPlayers(): ExternalPlayerProfile[] {
  return state.players
    .map(normalizePlayer)
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

function validateExePath(p: string): string | null {
  const s = p.trim();
  if (!s) return '请选择可执行文件路径。';
  if (/[<>|"*?]/.test(s)) return '可执行文件路径包含非法字符。';
  if (!/^[a-zA-Z]:[\\/]|^\\\\|^\//.test(s)) return '请填写完整的可执行文件路径。';
  if (!/\.(exe|bat|cmd|com)$/i.test(s)) return '请选择可执行文件（.exe / .bat / .cmd / .com）。';
  if (/missing|不存在/i.test(s)) return '可执行文件不存在或无法访问。';
  return null;
}

function validateTemplate(t: string): string | null {
  const s = t.trim();
  if (!s) return '参数模板不能为空，且必须包含 {url}。';
  if (!s.includes('{url}')) return '参数模板必须包含 {url} 占位符。';
  const vars = s.match(/\{[a-zA-Z_][a-zA-Z0-9_]*\}/g) ?? [];
  const unknown = vars.find((v) => v !== '{url}' && v !== '{title}');
  if (unknown) return `参数模板包含不支持的占位符 ${unknown}，仅支持 {url} 与 {title}。`;
  const quoteCount = (s.match(/"/g) ?? []).length;
  if (quoteCount % 2 !== 0) return '参数模板中的引号未成对。';
  return null;
}

function upsertPlayer(args: Args): ExternalPlayerProfile {
  const raw = (args.profile ?? {}) as Record<string, unknown>;
  const idRaw = raw.id;
  const hasId = typeof idRaw === 'number' && Number.isFinite(idRaw) && idRaw > 0;
  const name = str(raw.name).trim();
  const exePath = str(raw.executable_path).trim();
  const template = str(raw.args_template).trim();

  if (name.length < 1 || name.length > 60) {
    throw new SleetError(5002, '播放器名称需为 1–60 个字符。');
  }

  if (hasId) {
    const existing = state.players.find((p) => p.id === Math.floor(Number(idRaw)));
    if (!existing) throw new SleetError(5001, '未找到该播放器配置，可能已被删除。');
    const isSystem = existing.is_builtin && existing.preset_key === 'system';
    // The system preset always uses the plain `{url}` template; ignore its template field.
    if (!isSystem) {
      const tplErr = validateTemplate(template);
      if (tplErr) throw new SleetError(5002, tplErr);
    }
    if (exePath) {
      const pathErr = validateExePath(exePath);
      if (pathErr) throw new SleetError(5001, pathErr);
    } else if (!isSystem) {
      // Empty path for an existing profile is allowed only when the preset resolves.
      const probe = normalizePlayer({ ...existing, executable_path: '' });
      if (!probe.detected) {
        throw new SleetError(5001, '未检测到该播放器的安装路径，请手动选择可执行文件。');
      }
    }
    existing.name = name;
    existing.executable_path = isSystem ? '' : exePath;
    existing.args_template = isSystem ? '{url}' : template;
    save();
    return normalizePlayer(existing);
  }

  // New custom profile: path is required and must look like an executable.
  const tplErr = validateTemplate(template);
  if (tplErr) throw new SleetError(5002, tplErr);
  const pathErr = validateExePath(exePath);
  if (pathErr) throw new SleetError(5001, pathErr);
  const maxSort = state.players.reduce((m, p) => Math.max(m, p.sort_order), 0);
  const created: ExternalPlayerProfile = {
    id: nextId(),
    preset_key: null,
    name,
    executable_path: exePath,
    resolved_path: exePath,
    args_template: template,
    enabled: true,
    is_builtin: false,
    sort_order: maxSort + 10,
    detected: true,
  };
  state.players.push(created);
  save();
  return normalizePlayer(created);
}

function deletePlayer(args: Args): Record<string, never> {
  const id = num(args.id, 0);
  const idx = state.players.findIndex((p) => p.id === id);
  if (idx < 0) throw new SleetError(5001, '未找到该播放器配置。');
  const p = state.players[idx];
  if (p.is_builtin) {
    // Built-in presets are disabled rather than deleted (mirrors backend).
    p.enabled = false;
  } else {
    state.players.splice(idx, 1);
  }
  save();
  return {};
}

function launchPlayer(args: Args): ExternalLaunchResult {
  const profiles = listPlayers();
  const profileId = num(args.profileId, 0);
  let profile = profileId > 0 ? profiles.find((p) => p.id === profileId) : undefined;
  if (profileId > 0 && !profile) throw new SleetError(5003, '未找到所选的外部播放器。');
  if (!profile) profile = profiles.find((p) => p.enabled && p.detected);
  if (!profile) throw new SleetError(5001, '未检测到可用的外部播放器，请先在设置中添加或检测播放器。');
  if (!profile.enabled) throw new SleetError(5001, `「${profile.name}」已停用，请先启用或选择其他播放器。`);
  if (!profile.detected) {
    throw new SleetError(5001, `未检测到「${profile.name}」的可执行文件，请检查安装路径。`);
  }
  const url = str(args.url).trim();
  const proxyUrl = str(args.proxyUrl).trim();
  if (!url && !proxyUrl) throw new SleetError(5002, '缺少播放地址，无法启动外部播放器。');
  return {
    launched: true,
    profile_name: profile.name,
    proxy_url: proxyUrl || null,
  };
}

// ---------------------------------------------------------------------------
// Posters (inline SVG data URIs; never touches the network)
// ---------------------------------------------------------------------------

const POSTER_PALETTES: Array<[string, string, string]> = [
  ['#0f172a', '#312e81', '#818cf8'],
  ['#1e1b4b', '#701a75', '#f0abfc'],
  ['#0b3b36', '#0e7490', '#67e8f9'],
  ['#3b1a12', '#b45309', '#fcd34d'],
  ['#1f2937', '#0e7490', '#a5f3fc'],
  ['#2a1230', '#9d174d', '#fda4af'],
  ['#14281d', '#15803d', '#86efac'],
  ['#1c1917', '#9a3412', '#fdba74'],
  ['#101b3a', '#1d4ed8', '#93c5fd'],
  ['#241a12', '#a16207', '#fde68a'],
];

const posterCache = new Map<string, { data: string; bytes: number }>();

function escXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapTitle(title: string, maxChars: number, maxLines: number): string[] {
  const chars = Array.from(title);
  const lines: string[] = [];
  let idx = 0;
  while (idx < chars.length && lines.length < maxLines) {
    lines.push(chars.slice(idx, idx + maxChars).join(''));
    idx += maxChars;
  }
  if (idx < chars.length && lines.length > 0) {
    const last = Array.from(lines[lines.length - 1]);
    last[maxChars - 1] = '…';
    lines[lines.length - 1] = last.join('');
  }
  return lines.length ? lines : ['SleeTV'];
}

function coverSvg(title: string, c0: string, c1: string, c2: string): string {
  const lines = wrapTitle(title, 4, 3);
  const fontSize = lines.length === 1 ? (Array.from(lines[0]).length <= 2 ? 78 : 62) : lines.length === 2 ? 50 : 40;
  const lineHeight = Math.round(fontSize * 1.28);
  const startY = 330 - ((lines.length - 1) * lineHeight) / 2;
  const textEls = lines
    .map(
      (ln, i) =>
        `<text x="210" y="${Math.round(startY + i * lineHeight)}" text-anchor="middle" font-family="'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif" font-size="${fontSize}" font-weight="700" fill="#ffffff" letter-spacing="2">${escXml(ln)}</text>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="630" viewBox="0 0 420 630">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset="0.55" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<radialGradient id="r" cx="0.82" cy="0.12" r="0.95"><stop offset="0" stop-color="#ffffff" stop-opacity="0.36"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
</defs>
<rect width="420" height="630" fill="url(#g)"/>
<rect width="420" height="630" fill="url(#r)"/>
<circle cx="342" cy="96" r="132" fill="#ffffff" opacity="0.07"/>
<circle cx="66" cy="548" r="176" fill="#000000" opacity="0.16"/>
<circle cx="210" cy="118" r="52" fill="none" stroke="#ffffff" stroke-opacity="0.26" stroke-width="2"/>
<circle cx="210" cy="118" r="28" fill="#ffffff" opacity="0.1"/>
<path d="M55 420 C 140 370, 280 470, 365 400" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="2"/>
<rect x="20" y="20" width="380" height="590" rx="18" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-width="1.5"/>
${textEls}
<text x="210" y="588" text-anchor="middle" font-family="'Segoe UI',Arial,sans-serif" font-size="13" letter-spacing="5" fill="#ffffff" fill-opacity="0.62">SLEETV PREVIEW</text>
</svg>`;
}

function backdropSvg(title: string, c0: string, c1: string, c2: string): string {
  const lines = wrapTitle(title, 7, 2);
  const textEls = lines
    .map(
      (ln, i) =>
        `<text x="80" y="${476 + i * 88}" font-family="'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif" font-size="74" font-weight="700" fill="#ffffff" letter-spacing="4">${escXml(ln)}</text>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset="0.55" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
<radialGradient id="r" cx="0.78" cy="0.2" r="0.8"><stop offset="0" stop-color="#ffffff" stop-opacity="0.34"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0.35" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.72"/></linearGradient>
</defs>
<rect width="1280" height="720" fill="url(#g)"/>
<rect width="1280" height="720" fill="url(#r)"/>
<circle cx="1010" cy="190" r="250" fill="#ffffff" opacity="0.07"/>
<circle cx="180" cy="620" r="300" fill="#000000" opacity="0.14"/>
<circle cx="1010" cy="190" r="120" fill="none" stroke="#ffffff" stroke-opacity="0.2" stroke-width="3"/>
<rect width="1280" height="720" fill="url(#v)"/>
${textEls}
<text x="84" y="572" font-family="'Segoe UI',Arial,sans-serif" font-size="17" letter-spacing="7" fill="#ffffff" fill-opacity="0.7">SLEETV PREVIEW</text>
</svg>`;
}

function logoSvg(name: string, c0: string, c1: string, c2: string): string {
  const ch = Array.from(name.trim())[0] ?? 'S';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset="0.55" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
</defs>
<rect width="256" height="256" rx="64" fill="url(#g)"/>
<circle cx="206" cy="48" r="70" fill="#ffffff" opacity="0.12"/>
<text x="128" y="170" text-anchor="middle" font-family="'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif" font-size="120" font-weight="700" fill="#ffffff">${escXml(ch)}</text>
</svg>`;
}

function posterSvg(url: string, _width: number): string {
  let kind = 'poster';
  let title = '';
  let paletteIdx = hash32(url) % POSTER_PALETTES.length;
  try {
    const u = new URL(url);
    const first = u.pathname.split('/').filter(Boolean)[0] || '';
    if (first) kind = first.toLowerCase();
    const t = u.searchParams.get('t') || u.searchParams.get('n') || '';
    if (t) title = t;
    const kRaw = u.searchParams.get('k');
    if (kRaw !== null && kRaw !== '' && Number.isFinite(Number(kRaw))) {
      paletteIdx = Math.abs(Math.floor(Number(kRaw))) % POSTER_PALETTES.length;
    }
  } catch {
    /* keep defaults derived from the hash */
  }
  if (!title) title = 'SleeTV';
  const [c0, c1, c2] = POSTER_PALETTES[paletteIdx];
  if (kind === 'backdrop') return backdropSvg(title, c0, c1, c2);
  if (kind === 'logo') return logoSvg(title, c0, c1, c2);
  return coverSvg(title, c0, c1, c2);
}

function posterFetch(args: Args): PosterResult {
  const url = str(args.url).trim();
  if (!url) throw new SleetError(8001, '海报地址为空。');
  const width = Math.max(0, Math.floor(num(args.width, 0)));
  const key = `${url}#${width}`;
  const asset_path = `mock://cache/${hashHex(key)}.svg`;
  const hit = posterCache.get(key);
  if (hit) {
    return { url: hit.data, asset_path, from_cache: true, byte_size: hit.bytes };
  }
  const svg = posterSvg(url, width);
  const data = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const byte_size = new TextEncoder().encode(svg).length;
  posterCache.set(key, { data, bytes: byte_size });
  return { url: data, asset_path, from_cache: false, byte_size };
}

function purgePosterCache(): PosterPurgeResult {
  let removed_files = 0;
  let freed_bytes = 0;
  for (const p of posterCache.values()) {
    removed_files += 1;
    freed_bytes += p.bytes;
  }
  posterCache.clear();
  return { removed_files, freed_bytes };
}

// ---------------------------------------------------------------------------
// Diagnostics, telemetry, compliance, session
// ---------------------------------------------------------------------------

function diagnostics(): Diagnostics {
  let posterBytes = 0;
  for (const p of posterCache.values()) posterBytes += p.bytes;
  return {
    app_version: APP_VERSION,
    os_version: 'Windows（浏览器预览）',
    webview2_version: '浏览器预览模式（非 WebView2）',
    db_path: '预览模式：数据保存在浏览器 localStorage',
    log_path: '预览模式：不写入日志文件',
    data_dir: '预览模式：浏览器本地存储',
    cache_bytes: posterBytes + 32768,
    poster_files: posterCache.size,
    trusted_target_count: state.trusted.length,
    proxy_port: 47800,
    source_count: state.sources.length,
    site_count: state.sites.filter((s) => s.enabled).length,
  };
}

const CLIENT_EVENTS = new Set([
  'page_view',
  'play_start',
  'play_pause',
  'play_seek',
  'theme_change',
  'search_submit',
  'favorite_toggle',
  'external_play_request',
  'onboarding_step',
]);

function trackTelemetry(args: Args): Record<string, never> {
  const eventName = str(args.eventName);
  if (!CLIENT_EVENTS.has(eventName)) return {};
  const rawParams =
    args.params && typeof args.params === 'object' && !Array.isArray(args.params)
      ? (args.params as Record<string, unknown>)
      : {};
  // Defense in depth: never keep free-text fields that could hold titles/URLs/keywords.
  const safe: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawParams)) {
    if (/title|url|keyword|name|key/i.test(k)) continue;
    if (typeof v === 'string') safe[k] = v.slice(0, 64);
    else if (typeof v === 'number' || typeof v === 'boolean') safe[k] = v;
  }
  state.telemetry.push({
    id: state.telemetry.length + 1,
    event_name: eventName,
    timestamp: nowSec(),
    params: safe,
  });
  if (state.telemetry.length > 300) state.telemetry.splice(0, state.telemetry.length - 300);
  save();
  return {};
}

function csvField(v: string): string {
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

function parseTimeArg(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v > 1e12 ? v : v * 1000;
  if (typeof v === 'string' && v.trim()) {
    const asNum = Number(v);
    if (Number.isFinite(asNum)) return asNum > 1e12 ? asNum : asNum * 1000;
    return Date.parse(v);
  }
  return NaN;
}

function exportTelemetry(args: Args): { csv: string } {
  const fromMs = parseTimeArg(args.from);
  const toMs = parseTimeArg(args.to);
  const rows = state.telemetry
    .slice()
    .sort((a, b) => a.timestamp - b.timestamp || a.id - b.id)
    .filter((r) => {
      const ms = r.timestamp * 1000;
      if (Number.isFinite(fromMs) && ms < fromMs) return false;
      if (Number.isFinite(toMs) && ms > toMs) return false;
      return true;
    });
  const activeSourceId = num(state.settings.active_source_id, 0);
  const activeSiteId = num(state.settings.active_site_id, 0);
  const sourceHash = activeSourceId > 0 ? hashHex(`source:${activeSourceId}`) : '';
  const siteHash = activeSiteId > 0 ? hashHex(`site:${activeSiteId}`) : '';
  const lines = ['id,event_name,timestamp,source_hash,site_hash,params_json'];
  rows.forEach((r, i) => {
    lines.push(
      [
        String(i + 1),
        csvField(r.event_name),
        new Date(r.timestamp * 1000).toISOString(),
        sourceHash,
        siteHash,
        csvField(JSON.stringify(r.params)),
      ].join(','),
    );
  });
  return { csv: `${lines.join('\n')}\n` };
}

function complianceStatus(): ComplianceStatus {
  return {
    confirmed: state.confirmed,
    version: COMPLIANCE_VERSION,
    confirmed_at: state.confirmed_at,
  };
}

let sessionCounter = 0;

function sessionStart(): SessionInfo {
  sessionCounter += 1;
  return {
    session_id: `mock-session-${Date.now().toString(36)}-${sessionCounter}`,
    recovered_from_crash: crashSim,
    last_page: typeof state.settings.last_page === 'string' ? state.settings.last_page : '',
    started_at: nowSec(),
    version: APP_VERSION,
  };
}

// ---------------------------------------------------------------------------
// Command dispatcher
// ---------------------------------------------------------------------------

async function handle(cmd: string, args: Args): Promise<unknown> {
  switch (cmd) {
    // ----- compliance & session -----
    case 'compliance_status':
      return complianceStatus();
    case 'compliance_confirm': {
      if (bool(args.accepted)) {
        state.confirmed = true;
        state.confirmed_at = nowSec();
        save();
      }
      return { confirmed: state.confirmed };
    }
    case 'session_start':
      return sessionStart();
    case 'session_clean_exit':
      return {};
    case 'window_close_now': {
      try {
        window.close();
      } catch {
        /* browsers may refuse to close non-script-opened windows */
      }
      return {};
    }

    // ----- config sources & sites -----
    case 'config_source_list':
      return listConfigSources();
    case 'config_source_import':
      return importConfig(args);
    case 'config_source_refresh':
      return refreshConfig(args);
    case 'config_source_update':
      return updateConfig(args);
    case 'config_source_delete':
      return deleteConfig(args);
    case 'config_source_raw_json': {
      const src = findSource(num(args.id, 0));
      if (!src) throw new SleetError(1004, '配置源不存在或已被删除。');
      return { raw_json: rawJsonFor(src) };
    }
    case 'site_list':
      return listSites(args);
    case 'site_update':
      return updateSite(args);
    case 'site_probe':
      return probeSite(args);

    // ----- catalog -----
    case 'catalog_categories': {
      requireSite(num(args.siteId, 0));
      return CATEGORIES.map((c) => ({ ...c }));
    }
    case 'catalog_list':
      return catalogList(args);
    case 'vod_detail':
      return vodDetail(args);
    case 'vod_detail_cache_peek':
      return { basic: null, detail: null, lines_fresh: false };
    case 'vod_detail_cancel':
      return { cancelled: true, waiters_cancelled: 0 };
    case 'catalog_search':
      return startSearch(args);
    case 'catalog_search_cancel': {
      cancelSearch(str(args.requestId));
      return {};
    }

    // ----- playback -----
    case 'play_resolve':
      return playResolve(args);
    case 'play_progress_save':
      return saveProgress(args);
    case 'play_report_error':
      return {};
    case 'play_cache_invalidate':
      return { invalidated: false, removed: 0 };
    case 'scheduler_stats':
      return { scheduler: {}, cache: {}, js_workers: {}, generation: 0 };
    case 'proxy_session_close':
      return {};
    case 'history_list':
      return historyList(args);
    case 'history_delete':
      return historyDelete(args);
    case 'history_clear':
      return historyClear(args);
    case 'favorite_list':
      return favoriteList(args);
    case 'favorite_toggle':
      return favoriteToggle(args);

    // ----- live tv -----
    case 'live_source_list':
      return listLiveSources();
    case 'live_source_import':
      return importLiveSource(args);
    case 'live_source_delete':
      return deleteLiveSource(args);
    case 'live_source_update':
      return updateLiveSource(args);
    case 'live_group_list':
      return listLiveGroups(num(args.liveSourceId, 0));
    case 'live_channel_list':
      return listLiveChannels(args);
    case 'live_channel_switch':
      return switchLiveChannel(args);
    case 'live_diagnose':
      return diagnoseLive(args);
    case 'live_channel_favorite_add':
      return addLiveFavorite(num(args.channelId, 0));
    case 'live_channel_favorite_remove':
      return removeFavorite(num(args.favoriteId, 0));

    // ----- settings -----
    case 'settings_get':
      return settingsGet(args);
    case 'settings_set':
      return settingsSet(args);
    case 'trusted_target_list':
      return listTrusted();
    case 'trusted_target_add':
      return addTrusted(args);
    case 'trusted_target_remove':
      return removeTrusted(args);

    // ----- external players -----
    case 'external_player_list_profiles':
      return listPlayers();
    case 'external_player_upsert_profile':
      return upsertPlayer(args);
    case 'external_player_delete_profile':
      return deletePlayer(args);
    case 'external_player_launch':
      return launchPlayer(args);

    // ----- posters, diagnostics, telemetry -----
    case 'poster_fetch':
      return posterFetch(args);
    case 'poster_cache_purge':
      return purgePosterCache();
    case 'system_diagnostics':
      return diagnostics();
    case 'telemetry_track':
      return trackTelemetry(args);
    case 'telemetry_export':
      return exportTelemetry(args);

    default:
      throw new SleetError(9000, `预览后端尚未模拟该命令：${cmd}`);
  }
}

// ---------------------------------------------------------------------------
// Install bridge
// ---------------------------------------------------------------------------

if (typeof window !== 'undefined' && !('__TAURI_INTERNALS__' in window)) {
  window.__SLEET_MOCK__ = {
    handle: (cmd: string, args: Record<string, unknown>) => handle(cmd, args ?? {}),
    subscribe,
  };
}
