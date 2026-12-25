// Relevance ranking for aggregated search results.
//
// Sources (Maccms searches especially) often match a keyword against actors,
// directors or descriptions, so their native order can put loosely related
// titles above exact matches. Every result is scored against the keyword:

import type { MediaItem } from '../types';

/** Lowercase, NFKC-normalised, punctuation/space-free form for comparison. */
export function normalizeForMatch(input: string): string {
  return (input || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

function keywordTokens(keyword: string): string[] {
  return (keyword || '')
    .normalize('NFKC')
    .toLowerCase()
    .split(/[\s\p{P}\p{S}]+/u)
    .map((t) => t.replace(/[^\p{L}\p{N}]+/gu, ''))
    .filter(Boolean);
}

export type RelevanceItem = Pick<MediaItem, 'title' | 'category' | 'description' | 'alt_sources'> &
  Partial<Pick<MediaItem, 'actor' | 'director' | 'year' | 'site_key' | 'site_name' | 'source_name'>>;

/**
 * Sources whose results always sink below every regular result. AI-generated
 * short-drama feeds flood searches with loosely matched titles, so they are
 * demoted to the very bottom regardless of how well the keyword matches.
 */
const LOW_WEIGHT_SOURCE_RE = /(^|[^a-z])(ai剧|ai短剧|ai漫剧|ai动画|ai生成)/i;

function sourceIsLowWeight(key: string, names: string): boolean {
  if (/^aidj/i.test((key || '').trim())) return true;
  return LOW_WEIGHT_SOURCE_RE.test(names || '');
}

function isLowWeightSource(item: RelevanceItem): boolean {
  const own = sourceIsLowWeight(item.site_key || '', `${item.site_name || ''} ${item.source_name || ''}`);
  if (!own) return false;
  const alts = item.alt_sources ?? [];
  if (alts.length === 0) return true;
  // The same work is also carried by a regular source: keep it in normal
  // ranking instead of sinking it with the AI feed.
  return !alts.some((r) => !sourceIsLowWeight('', `${r.site_name || ''} ${r.source_name || ''}`));
}

/** Large negative offset that keeps low-weight sources at the tail of the list. */
const LOW_WEIGHT_PENALTY = -100000;

export function relevanceScore(item: RelevanceItem, keyword: string): number {
  const base = baseRelevanceScore(item, keyword);
  return isLowWeightSource(item) ? LOW_WEIGHT_PENALTY + Math.min(base, 99) : base;
}

function baseRelevanceScore(item: RelevanceItem, keyword: string): number {
  const k = normalizeForMatch(keyword);
  if (!k) return 0;
  const title = normalizeForMatch(item.title || '');
  if (!title) return 0;

  const sources = 1 + (item.alt_sources?.length ?? 0);
  const multiSourceBonus = Math.min(8, sources - 1) * 8;
  const tokens = keywordTokens(keyword);
  const category = normalizeForMatch(item.category || '');

  let score = 0;
  if (title === k) {
    score = 1000;
  } else if (title.startsWith(k)) {
    score = 880 - Math.min(70, Math.max(0, title.length - k.length) * 3);
  } else if (title.includes(k)) {
    score = 780 - Math.min(90, Math.max(0, title.length - k.length) * 3);
  } else if (tokens.length > 1) {
    const matched = tokens.filter((t) => title.includes(t)).length;
    if (matched === tokens.length) score = 700;
    else if (matched > 0) score = 300 + Math.round(220 * (matched / tokens.length));
  }

  if (score > 0) {
    if (category && category.includes(k)) score += 25;
    score += multiSourceBonus;
    return score;
  }

  // Fallback tiers for results that do not contain the keyword in the title.
  const kChars = Array.from(new Set(Array.from(k)));
  let hit = 0;
  for (const ch of kChars) {
    if (title.includes(ch)) hit += 1;
  }
  const overlap = hit / Math.max(1, kChars.length);
  if (overlap >= 0.5) return Math.round(300 * overlap) + Math.round(overlap * multiSourceBonus);

  const people = normalizeForMatch(`${item.actor || ''} ${item.director || ''}`);
  if (tokens.some((t) => people.includes(t)) || (k.length >= 2 && people.includes(k))) return 140 + multiSourceBonus;

  if (category && (category.includes(k) || (k.length >= 2 && k.includes(category)))) return 110 + multiSourceBonus;

  const desc = normalizeForMatch(item.description || '');
  if (desc.includes(k)) return 80 + multiSourceBonus;

  const year = normalizeForMatch(item.year || '');
  if (year && year === k) return 60 + multiSourceBonus;

  return 0;
}

/** Pre-compute scores once, then stable-sort descending by relevance. */
export function sortByRelevance<T extends RelevanceItem>(items: T[], keyword: string): T[] {
  if (!keyword.trim() || items.length < 2) return items;
  const scored = items.map((item, index) => ({ item, index, score: relevanceScore(item, keyword) }));
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((x) => x.item);
}
