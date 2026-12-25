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
};

export function isCollectionKind(v: unknown): v is CollectionKind {
  return v === 'movie' || v === 'series' || v === 'anime';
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
  /(综艺|纪录|解说|短剧|预告|花絮|片花|福利|伦理|写真|音乐|歌曲|\bmv\b|体育|赛事|新闻|资讯|财经|娱乐|搞笑|访谈|脱口秀|相声|小品|戏曲|晚会|颁奖|直播)/i;

/**
 * Map a TVBox category name (e.g. 电影, 动作片, 国产剧, 日韩动漫) onto one of the
 * content-first sections. Returns null when the category does not belong to a
 * supported section (综艺 / 纪录片 / 解说 etc.).
 */
export function categoryKindOf(name: string): CollectionKind | null {
  const n = (name || '').trim();
  if (!n) return null;
  if (EXCLUDE_RE.test(n)) return null;
  if (/(动漫|动画|番剧|国漫|日漫|韩漫|美漫|港漫|卡通|anime)/i.test(n)) return 'anime';
  if (/剧场版/.test(n)) return 'movie';
  if (/(电影|影片|大片|movie|film)/i.test(n)) return 'movie';
  if (/剧/.test(n)) return 'series';
  if (/片$/.test(n)) return 'movie';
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

export async function fetchCategories(siteId: number): Promise<Category[]> {
  const hit = categoryCache.get(siteId);
  if (hit && Date.now() - hit.at < CATEGORY_TTL) return hit.cats;
  const raw = await call<Category[]>('catalog_categories', { siteId });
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
): Promise<Page<MediaItem>> {
  const res = await call<Page<MediaItem>>('catalog_list', {
    siteId,
    categoryId,
    page,
    pageSize,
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
): Promise<{ items: MediaItem[]; categories: Category[]; hasMore: boolean }> {
  const picked = pickCategoriesForKind(cats, kind);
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
