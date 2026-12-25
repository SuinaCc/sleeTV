// Catalog aggregation helpers shared by the content-first pages
// (现在观看 / 电影 / 剧集 / 动漫 / 搜索): category classification, conservative
// cross-source dedupe and the cached category lookup.

import { call } from './ipc';
import type { Category, CollectionKind, MediaItem, Page, SiteRef } from '../types';

export type { CollectionKind };

export interface CollectionMeta {
  kind: CollectionKind;
  label: string;
  heading: string;
  description: string;
}

export const COLLECTION_META: Record<CollectionKind, CollectionMeta> = {
  movie: {
    kind: 'movie',
    label: '电影',
    heading: '电影',
    description: '汇总各来源的电影内容，按类型、年份、地区与来源筛选。',
  },
  series: {
    kind: 'series',
    label: '剧集',
    heading: '剧集',
    description: '汇总各来源的电视剧与连续剧，选来源、线路和集数后播放。',
  },
  anime: {
    kind: 'anime',
    label: '动漫',
    heading: '动漫',
    description: '汇总各来源的动漫与动画内容。',
  },
  variety: {
    kind: 'variety',
    label: '综艺',
    heading: '综艺',
    description: '汇总各来源的综艺与真人秀内容。',
  },
};

export function isCollectionKind(v: unknown): v is CollectionKind {
  return v === 'movie' || v === 'series' || v === 'anime' || v === 'variety';
}

// ---------------------------------------------------------------------------
// Dedupe / merge
// ---------------------------------------------------------------------------

/** Conservative dedupe key: trimmed lowercase title + raw year (same as backend). */
export function itemDedupeKey(item: Pick<MediaItem, 'title' | 'year' | 'site_id' | 'key'>): string {
  const title = (item.title || '').trim().toLowerCase();
  if (!title) return `\u0002${item.site_id}:${item.key}`;
  return `${title}\u0001${(item.year || '').trim()}`;
}

function cloneItem(item: MediaItem): MediaItem {
  return { ...item, alt_sources: Array.isArray(item.alt_sources) ? item.alt_sources.slice() : [] };
}

/**
 * Merge the same work coming from several sources into one card. Only items
 * with identical normalized title and year are merged; anything less certain
 * stays separate. Additional sources are recorded in `alt_sources`.
 */
export function mergeMediaItems(items: MediaItem[]): MediaItem[] {
  const out: MediaItem[] = [];
  const index = new Map<string, number>();
  for (const it of items) {
    if (!it || it.is_folder) continue;
    const key = itemDedupeKey(it);
    const pos = index.get(key);
    if (pos === undefined) {
      index.set(key, out.length);
      out.push(cloneItem(it));
      continue;
    }
    const existing = out[pos];
    const refs = existing.alt_sources.slice();
    const addRef = (r: SiteRef) => {
      if (r.site_id === existing.site_id && r.item_key === existing.key) return;
      if (refs.length >= 8) return;
      if (refs.some((x) => x.site_id === r.site_id && x.item_key === r.item_key)) return;
      refs.push(r);
    };
    for (const r of it.alt_sources ?? []) addRef(r);
    addRef({
      source_id: it.source_id,
      source_name: it.source_name,
      site_id: it.site_id,
      site_name: it.site_name,
      item_key: it.key,
    });
    if (refs.length !== existing.alt_sources.length) out[pos] = { ...existing, alt_sources: refs };
  }
  return out;
}

/** Number of distinct playable sources for an item (itself + alt sources). */
export function sourceCountOf(item: Pick<MediaItem, 'alt_sources'>): number {
  return 1 + (item.alt_sources?.length ?? 0);
}

// ---------------------------------------------------------------------------
// Category classification
// ---------------------------------------------------------------------------

const EXCLUDE_RE =
  /(纪录|解说|短剧|预告|花絮|片花|福利|伦理|写真|音乐|歌曲|\bmv\b|体育|赛事|新闻|资讯|财经|颁奖|直播)/i;

const VARIETY_RE = /(综艺|真人秀|脱口秀|访谈|相声|小品|戏曲|晚会|娱乐|搞笑)/;

/**
 * Map a TVBox category name (e.g. 电影, 动作片, 国产剧, 日韩动漫, 大陆综艺) onto one
 * of the content-first sections. Returns null when the category does not
 * belong to a supported section (纪录片 / 解说 etc.).
 */
export function categoryKindOf(name: string): CollectionKind | null {
  const n = (name || '').trim();
  if (!n) return null;
  if (EXCLUDE_RE.test(n)) return null;
  if (VARIETY_RE.test(n)) return 'variety';
  if (/(动漫|动画|番剧|国漫|日漫|韩漫|美漫|港漫|卡通|anime)/i.test(n)) return 'anime';
  if (/剧场版/.test(n)) return 'movie';
  if (/(电影|影片|大片|movie|film)/i.test(n)) return 'movie';
  // Check the "…片" suffix before the "剧" substring so 喜剧片 / 剧情片 / 悲剧片
  // stay movies instead of being misread as series.
  if (/片$/.test(n)) return 'movie';
  if (/剧/.test(n)) return 'series';
  return null;
}

/** Infer the section of a catalog/search item from its category label. */
export function itemKindOf(item: Pick<MediaItem, 'category' | 'category_id'>): CollectionKind | null {
  const byName = categoryKindOf(item.category || '');
  if (byName) return byName;
  if (item.category_id && /^[a-z]+$/i.test(item.category_id)) return categoryKindOf(item.category_id);
  return null;
}

const EXACT_NAMES: Record<CollectionKind, RegExp> = {
  movie: /^(电影|影片|movies?|films?)$/i,
  series: /^(电视剧|连续剧|剧集|series|tv)$/i,
  anime: /^(动漫|动画|番剧|anime)$/i,
  variety: /^(综艺|综艺节目|variety|show)$/i,
};

export function isTopLevelCategory(cat: Category, all: Category[]): boolean {
  const pid = (cat.pid || '').trim();
  if (!pid || pid === '0' || pid === cat.id) return true;
  return !all.some((c) => c.id === pid);
}

/**
 * Pick the categories of a site that feed a content section. Prefers top-level
 * categories (e.g. 电影 / 电视剧 / 动漫); falls back to matching leaf categories.
 */
export function pickCategoriesForKind(cats: Category[], kind: CollectionKind): Category[] {
  const matched = cats.filter((c) => categoryKindOf(c.name) === kind);
  if (matched.length === 0) return [];
  const tops = matched.filter((c) => isTopLevelCategory(c, cats));
  const list = tops.length > 0 ? tops : matched;
  const cleaned = list.filter((c) => c.id);
  const scored = cleaned.map((c, i) => ({
    c,
    i,
    score: EXACT_NAMES[kind].test(c.name.trim()) ? 0 : 1,
  }));
  scored.sort((a, b) => a.score - b.score || a.i - b.i);
  return scored.slice(0, 3).map((s) => s.c);
}

export function subCategoriesOf(cats: Category[], parentId: string): Category[] {
  return cats.filter((c) => c.pid === parentId && c.id !== parentId);
}

/** Split a multi-value area string ("中国大陆 / 香港") into tokens. */
export function splitAreas(area: string): string[] {
  return (area || '')
    .split(/[/,，、|]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const REGION_ALIASES: Record<string, string> = {
  中国大陆: '中国大陆',
  大陆: '中国大陆',
  内地: '中国大陆',
  中国内地: '中国大陆',
  中国香港: '中国香港',
  香港: '中国香港',
  香港特别行政区: '中国香港',
  中国台湾: '中国台湾',
  台湾: '中国台湾',
  台湾地区: '中国台湾',
  中国澳门: '中国澳门',
  澳门: '中国澳门',
  美国: '美国',
  韩国: '韩国',
  南韩: '韩国',
  日本: '日本',
  英国: '英国',
  法国: '法国',
  德国: '德国',
  意大利: '意大利',
  西班牙: '西班牙',
  俄罗斯: '俄罗斯',
  泰国: '泰国',
  印度: '印度',
  加拿大: '加拿大',
  澳大利亚: '澳大利亚',
  新西兰: '新西兰',
  新加坡: '新加坡',
  马来西亚: '马来西亚',
  越南: '越南',
  巴西: '巴西',
  墨西哥: '墨西哥',
};

/** Canonical region label so "大陆" and "中国大陆" collapse into one filter option. */
export function normalizeRegion(token: string): string {
  const raw = (token || '').trim();
  if (!raw) return '';
  if (REGION_ALIASES[raw]) return REGION_ALIASES[raw];
  if (raw.startsWith('中国') && raw.length >= 4) return raw;
  return raw;
}

export function regionMatches(itemArea: string, selected: string): boolean {
  const want = normalizeRegion(selected);
  if (!want) return false;
  return splitAreas(itemArea).some((t) => {
    const have = normalizeRegion(t);
    if (!have) return false;
    if (have === want) return true;
    return Math.min(have.length, want.length) >= 2 && (have.includes(want) || want.includes(have));
  });
}

const GENRE_SUFFIX_RE = /(电视剧|连续剧|剧集|剧场版|电影|影片|动漫|动画|番剧|片|剧)$/;

/**
 * Collapse category variants to a comparable core label:
 * 动作片 / 动作 → 动作，国产剧 → 国产，国产动漫 → 国产，欧美剧 → 欧美。
 */
export function genreOf(raw: string): string {
  let s = (raw || '').trim();
  for (let i = 0; i < 3; i++) {
    const next = s.replace(GENRE_SUFFIX_RE, '').trim();
    if (!next || next === s || next.length < 2) break;
    s = next;
  }
  return s;
}

export interface CollectionFilterState {
  years: string[];
  areas: string[];
  genres: string[];
  sources: number[];
}

// ---------------------------------------------------------------------------
// Fixed filter options
//
// Filter chips are intentionally static per section: they render instantly and
// never reshuffle while sources are still streaming in.
// ---------------------------------------------------------------------------

/** Years from the current year back to 2000, newest first. */
export const FIXED_YEARS: string[] = (() => {
  const top = new Date().getFullYear();
  const out: string[] = [];
  for (let y = top; y >= 2000; y--) out.push(String(y));
  return out;
})();

/** Canonical region names (keep in sync with REGION_ALIASES above). */
export const FIXED_REGIONS: string[] = [
  '中国大陆',
  '中国香港',
  '中国台湾',
  '美国',
  '韩国',
  '日本',
  '英国',
  '法国',
  '德国',
  '意大利',
  '西班牙',
  '俄罗斯',
  '泰国',
  '印度',
  '加拿大',
  '澳大利亚',
  '新西兰',
  '新加坡',
  '马来西亚',
  '越南',
];

/** Fixed genre chips per section. Matching is alias-aware via genreMatches. */
export const FIXED_GENRES: Record<CollectionKind, string[]> = {
  movie: [
    '动作',
    '喜剧',
    '爱情',
    '科幻',
    '动画',
    '悬疑',
    '惊悚',
    '恐怖',
    '犯罪',
    '剧情',
    '战争',
    '奇幻',
    '冒险',
    '武侠',
    '灾难',
    '历史',
    '传记',
    '家庭',
    '音乐',
    '歌舞',
    '运动',
    '古装',
    '纪录',
  ],
  series: ['国产', '港剧', '台剧', '日剧', '韩剧', '日韩', '美剧', '英剧', '泰剧', '欧美'],
  anime: ['国产', '日本', '日韩', '欧美', '港台'],
  variety: ['国产', '港台', '日韩', '欧美'],
};

/** Aliases so one chip can cover the naming variants sites use. */
const GENRE_ALIASES: Record<string, RegExp> = {
  国产: /国产|大陆|内地|中国/,
  港剧: /港/,
  台剧: /台/,
  日剧: /日/,
  韩剧: /韩/,
  日韩: /日韩|日|韩/,
  美剧: /美/,
  英剧: /英/,
  泰剧: /泰/,
  欧美: /欧美|美|英|法|德|意|西|俄/,
  港台: /港台|港|台/,
  日本: /日本|日/,
  纪录: /纪录|记录|纪实/,
};

/** Whether an item category (e.g. 动作片, 国产剧, 日韩动漫) satisfies a genre chip. */
export function genreMatches(rawCategory: string, selected: string): boolean {
  const cat = (rawCategory || '').trim();
  const sel = (selected || '').trim();
  if (!cat || !sel) return false;
  const g = genreOf(cat);
  if (g === sel || cat === sel) return true;
  const alias = GENRE_ALIASES[sel];
  if (alias) return alias.test(cat) || alias.test(g);
  if (g && (g.includes(sel) || sel.includes(g))) return Math.min(g.length, sel.length) >= 2;
  return false;
}

/** Shared filter matcher for the collection grid (year / region / genre / source). */
export function itemMatchesFilters(item: MediaItem, f: CollectionFilterState): boolean {
  if (f.years.length > 0) {
    const y = yearOf(item);
    if (!y || !f.years.includes(y)) return false;
  }
  if (f.areas.length > 0) {
    if (!f.areas.some((a) => regionMatches(item.area, a))) return false;
  }
  if (f.genres.length > 0) {
    if (!f.genres.some((g) => genreMatches(item.category, g))) return false;
  }
  if (f.sources.length > 0) {
    const ids = new Set<number>([item.site_id, ...(item.alt_sources ?? []).map((r) => r.site_id)]);
    if (!f.sources.some((id) => ids.has(id))) return false;
  }
  return true;
}

/** Deterministic ordering so the grid does not reshuffle as more sources arrive. */
export function sortCollectionItems<T extends MediaItem>(items: T[], sort: 'default' | 'newest'): T[] {
  const sourcesOf = (it: MediaItem) => 1 + (it.alt_sources?.length ?? 0);
  const indexed = items.map((item, index) => ({ item, index }));
  indexed.sort((a, b) => {
    const ya = Number(yearOf(a.item)) || 0;
    const yb = Number(yearOf(b.item)) || 0;
    if (sort === 'newest') return yb - ya || sourcesOf(b.item) - sourcesOf(a.item) || a.index - b.index;
    return sourcesOf(b.item) - sourcesOf(a.item) || yb - ya || a.index - b.index;
  });
  return indexed.map((x) => x.item);
}

/** Extract a 4-digit year from an item, or ''. */
export function yearOf(item: Pick<MediaItem, 'year'>): string {
  const m = (item.year || '').match(/\d{4}/);
  return m ? m[0] : '';
}

// ---------------------------------------------------------------------------
// Category cache + catalog page fetch
// ---------------------------------------------------------------------------

const categoryCache = new Map<number, { at: number; cats: Category[] }>();
const CATEGORY_TTL = 5 * 60 * 1000;

export async function fetchCategories(siteId: number, fresh = false): Promise<Category[]> {
  const hit = categoryCache.get(siteId);
  if (!fresh && hit && Date.now() - hit.at < CATEGORY_TTL) return hit.cats;
  const raw = await call<Category[]>('catalog_categories', { siteId, fresh });
  const list = Array.isArray(raw) ? raw.filter((c) => c && c.id) : [];
  categoryCache.set(siteId, { at: Date.now(), cats: list });
  return list;
}

export function invalidateCategoryCache(): void {
  categoryCache.clear();
}

export async function fetchCatalogPage(
  siteId: number,
  categoryId: string,
  page = 1,
  pageSize = 60,
  fresh = false,
): Promise<Page<MediaItem>> {
  const res = await call<Page<MediaItem>>('catalog_list', {
    siteId,
    categoryId,
    page,
    pageSize,
    fresh,
  });
  return {
    items: Array.isArray(res?.items) ? res.items : [],
    page: res?.page ?? page,
    page_size: res?.page_size ?? pageSize,
    total: res?.total ?? 0,
    page_count: res?.page_count ?? 0,
    has_more: Boolean(res?.has_more),
  };
}

/** Browse a cached per-kind catalog list (used by Home shelves). */
export async function fetchKindItems(
  siteId: number,
  cats: Category[],
  kind: CollectionKind,
  pageSize = 30,
  maxCategories = 3,
): Promise<{ items: MediaItem[]; categories: Category[]; hasMore: boolean }> {
  const picked = pickCategoriesForKind(cats, kind).slice(0, Math.max(1, maxCategories));
  if (picked.length === 0) return { items: [], categories: [], hasMore: false };
  const results = await Promise.all(
    picked.map(async (cat) => {
      try {
        const page = await fetchCatalogPage(siteId, cat.id, 1, pageSize);
        return { cat, page };
      } catch {
        return null;
      }
    }),
  );
  const items: MediaItem[] = [];
  let hasMore = false;
  const used: Category[] = [];
  for (const r of results) {
    if (!r) continue;
    const real = r.page.items.filter((it) => !it.is_folder);
    if (real.length === 0) continue;
    used.push(r.cat);
    items.push(...real);
    if (r.page.has_more) hasMore = true;
  }
  return { items: mergeMediaItems(items), categories: used, hasMore };
}

/** True when a page consists only of folder entries (TVBox sub-category folders). */
export function pageIsFolders(items: MediaItem[]): boolean {
  return items.length > 0 && items.every((it) => it.is_folder);
}
