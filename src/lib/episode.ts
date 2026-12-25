/**
 * Episode label parsing and formatting.
 *
 * Cloud-drive / netdisk sources often return raw file names as episode names,
 * e.g. `[1.40GB]169.mp4` or `[3.08GB]S01E15.1080p.mkv`. Rendering the raw name
 * in a narrow tile lets the ellipsis swallow the episode number, so we keep
 * the raw name for tooltips / accessibility and expose a compact label whose
 * primary line always carries a recognizable episode number.
 */

export interface EpisodeLabel {
  /** Always-visible short label, e.g. `第 15 集`. */
  primary: string;
  /** Optional short descriptor, e.g. `番外` / `上` / `第2季`. */
  secondary: string;
  /** Original trimmed episode name (falls back to primary when empty). */
  full: string;
  /** Extracted episode number (range start), or `null` when none was found. */
  number: number | null;
}

const EXT_RE = /\.(?:mp4|mkv|avi|mov|flv|wmv|webm|m4v|m2ts|ts|rmvb|rm|mpg|mpeg|3gp|zip|rar|7z)(?![A-Za-z0-9])/gi;
const SIZE_RE =
  /(?:[\[\(（【]\s*\d+(?:\.\d+)?\s*(?:tb|tib|gb|gib|mb|mib|kb|kib|[gtm])\s*[\]）】]?)|(?:\d+(?:\.\d+)?\s*(?:tb|tib|gb|gib|mb|mib|kb|kib))|(?:\d+\.\d+\s*[gtm](?![A-Za-z]))/gi;
const DATE_RE = /\b(?:19|20)\d{2}[-./年]\d{1,2}[-./月]\d{1,2}日?/g;

const QUALITY_RES: RegExp[] = [
  /(?<![A-Za-z0-9])(?:4k(?:\s*60帧?)?|8k|2k|2160p|1440p|1080p|1080i|720p|576p|480p)(?![A-Za-z0-9])/gi,
  /(?<![A-Za-z0-9])(?:hdr10\+?|hdr|dv|dovi|dolby[-_. ]?vision|web[-_. ]?dl|webrip|web[-_. ]?rip|bluray|blu[-_. ]?ray|bdrip|brrip|hdtv|remux|hevc|h\.?264|h\.?265|x264|x265|avc|av1|aac(?:\d(?:\.\d)?)?|dd\+?\d?(?:\.\d)?|ddp\d?(?:\.\d)?|dts(?:-hd)?|atmos|truehd|flac|10bit|8bit|hfr|60fps|30fps|24fps|50fps)(?![A-Za-z0-9])/gi,
  /(?:高码|高帧率|高帧|杜比视界|杜比|蓝光|原盘|无水印|迅雷|夸克|百度|阿里云|阿里|网盘|国粤双语|国粤|国英双语|国语|粤语|双语|中英字幕|中英双字|中文字幕|中字|简繁字幕|简繁|简体|繁体|无删减版|无删减|未删减|完整版|高清|超清|标清|抢先版|枪版)/gi,
];

const NOISE_TOKEN_RE =
  /^(?:4k|8k|2k|2160p|1440p|1080p|720p|576p|480p|hdr\d*|dv|dovi|web|dl|webrip|bluray|bdrip|remux|hevc|avc|av1|x?26[45]|aac|ddp?|dd\d|dts|atmos|truehd|flac|10bit|8bit|hfr|hd|bd|ts|tc|sd|new|v\d)$/i;

const BAD_STANDALONE = new Set([240, 264, 265, 360, 480, 576, 720, 1080, 1440, 2160, 4320]);

const CN_DIGITS: Record<string, number> = {
  零: 0,
  〇: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
};

interface NumberMatch {
  number: number;
  endNumber?: number;
  season?: number;
  start: number;
  length: number;
}

function toHalfWidth(text: string): string {
  return text
    .replace(/[！-～]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/　/g, ' ');
}

function stripNoise(text: string): string {
  let out = toHalfWidth(text);
  out = out.replace(EXT_RE, ' ');
  out = out.replace(SIZE_RE, ' ');
  out = out.replace(DATE_RE, ' ');
  for (const re of QUALITY_RES) out = out.replace(re, ' ');
  return out.replace(/\s+/g, ' ').trim();
}

function parseChineseNumber(text: string): number | null {
  if (!text) return null;
  let total = 0;
  let current = 0;
  for (const ch of text) {
    if (ch === '十') {
      total += (current || 1) * 10;
      current = 0;
    } else if (ch === '百') {
      total += (current || 1) * 100;
      current = 0;
    } else if (ch === '千') {
      total += (current || 1) * 1000;
      current = 0;
    } else {
      const digit = CN_DIGITS[ch];
      if (digit === undefined) return null;
      current = digit;
    }
  }
  return total + current;
}

function parseNumberToken(token: string): number | null {
  if (/^\d{1,4}$/.test(token)) return Number.parseInt(token, 10);
  return parseChineseNumber(token);
}

function isYear(value: number): boolean {
  return value >= 1900 && value <= 2099;
}

function validStandalone(value: number): boolean {
  return value >= 1 && value <= 999 && !BAD_STANDALONE.has(value) && !isYear(value);
}

function rangeEnd(raw: string | undefined, start: number): number | undefined {
  if (!raw) return undefined;
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value <= start || value > 9999) return undefined;
  return value;
}

function findEpisodeNumber(work: string): NumberMatch | null {
  // 第N集 / 第N-M集 (also 话 / 回 / 期 / 部 / 篇, including Chinese numerals).
  {
    const re = /第\s*(\d{1,4}|[零〇一二两三四五六七八九十百千]+)(?:\s*[-~至到]\s*(\d{1,4}))?\s*[集话話回期部篇]/;
    const m = re.exec(work);
    if (m) {
      const value = parseNumberToken(m[1]);
      if (value !== null) {
        return { number: value, endNumber: rangeEnd(m[2], value), start: m.index, length: m[0].length };
      }
    }
  }
  // N-M集 (range without 第).
  {
    const re = /(?<![A-Za-z0-9])(\d{1,4})\s*[-~至到]\s*(\d{1,4})\s*[集话話回期](?![0-9])/;
    const m = re.exec(work);
    if (m) {
      const value = Number.parseInt(m[1], 10);
      if (validStandalone(value)) {
        return { number: value, endNumber: rangeEnd(m[2], value), start: m.index, length: m[0].length };
      }
    }
  }
  // S01E05 / S01.E05 / S01 E05 / S01E05-06.
  {
    const re = /(?<![A-Za-z0-9])S(\d{1,2})\s*[._\- ]?\s*E(\d{1,4})(?:\s*[-~至到]\s*E?(\d{1,4}))?(?![A-Za-z0-9])/i;
    const m = re.exec(work);
    if (m) {
      const season = Number.parseInt(m[1], 10);
      const value = Number.parseInt(m[2], 10);
      if (Number.isFinite(value)) {
        return {
          number: value,
          endNumber: rangeEnd(m[3], value),
          season: Number.isFinite(season) ? season : undefined,
          start: m.index,
          length: m[0].length,
        };
      }
    }
  }
  // Episode 15 / EP15 / EP.15 / E15 / E15-16.
  {
    const re = /(?<![A-Za-z0-9])(?:EPISODE|EPIS|EP|E)\s*[._\-]?\s*(\d{1,4})(?:\s*[-~至到]\s*(\d{1,4}))?(?![A-Za-z0-9])/i;
    const m = re.exec(work);
    if (m) {
      const value = Number.parseInt(m[1], 10);
      if (Number.isFinite(value)) {
        return { number: value, endNumber: rangeEnd(m[2], value), start: m.index, length: m[0].length };
      }
    }
  }
  // N集 / N话 / N回 / N期 without 第.
  {
    const re = /(?<![A-Za-z0-9])(\d{1,4})\s*[集话話回期](?![0-9])/;
    const m = re.exec(work);
    if (m) {
      const value = Number.parseInt(m[1], 10);
      if (Number.isFinite(value)) {
        return { number: value, start: m.index, length: m[0].length };
      }
    }
  }
  // #15
  {
    const re = /#\s*(\d{1,4})(?![0-9])/;
    const m = re.exec(work);
    if (m) {
      const value = Number.parseInt(m[1], 10);
      if (Number.isFinite(value)) {
        return { number: value, start: m.index, length: m[0].length };
      }
    }
  }
  // [15] / 【15】 / (15).
  {
    const re = /[\[(（【]\s*(\d{1,4})\s*[\])）】]/;
    const m = re.exec(work);
    if (m) {
      const value = Number.parseInt(m[1], 10);
      if (validStandalone(value)) {
        return { number: value, start: m.index, length: m[0].length };
      }
    }
  }
  // Standalone numeric token (e.g. `[1.40GB]169.mp4` → `169`).
  {
    const re = /(?<![A-Za-z0-9])(?<!\d\.)(\d{1,4})(?![A-Za-z0-9]|\.\d)/g;
    let chosen: NumberMatch | null = null;
    for (let m = re.exec(work); m !== null; m = re.exec(work)) {
      const value = Number.parseInt(m[1], 10);
      if (validStandalone(value)) {
        chosen = { number: value, start: m.index, length: m[0].length };
      }
    }
    if (chosen) return chosen;
  }
  return null;
}

function tidyResidual(text: string): string {
  const rawTokens = text
    .replace(/[\[\(（【]/g, ' ')
    .replace(/[\]\)）】]/g, ' ')
    .replace(/[._\-–—·|/\\,:;!?~，。、；：！？]+/g, ' ')
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 0);
  const tokens: string[] = [];
  for (const token of rawTokens) {
    if (/^[\d.]+$/.test(token)) continue;
    if (NOISE_TOKEN_RE.test(token)) continue;
    tokens.push(token);
  }
  const joined = tokens.join(' ').trim();
  if (!joined) return '';
  const chars = Array.from(joined);
  return chars.length > 12 ? `${chars.slice(0, 11).join('')}…` : joined;
}

/**
 * Parse a raw episode name into a compact, always-legible label.
 *
 * When the name contains no recognizable episode number, the list position is
 * used as the primary label and the cleaned name (if any) is kept as the
 * secondary descriptor.
 */
export function episodeLabel(name: string, index: number): EpisodeLabel {
  const full = (name ?? '').trim();
  const fallbackPrimary = `第 ${Math.max(0, index) + 1} 集`;
  if (!full) {
    return { primary: fallbackPrimary, secondary: '', full: fallbackPrimary, number: null };
  }

  const work = stripNoise(full);
  const found = work ? findEpisodeNumber(work) : null;
  if (!found) {
    const secondary = tidyResidual(work);
    return {
      primary: fallbackPrimary,
      secondary: secondary && secondary !== fallbackPrimary ? secondary : '',
      full,
      number: null,
    };
  }

  const primary =
    found.endNumber !== undefined && found.endNumber > found.number
      ? `第 ${found.number}–${found.endNumber} 集`
      : `第 ${found.number} 集`;

  const rest = work.slice(0, found.start) + ' ' + work.slice(found.start + found.length);
  let secondary = tidyResidual(rest);
  if (found.season !== undefined && found.season > 1) {
    const seasonLabel = `第${found.season}季`;
    if (!secondary.includes(seasonLabel)) {
      secondary = secondary ? `${seasonLabel} ${secondary}` : seasonLabel;
    }
  }
  if (secondary === primary) secondary = '';

  return { primary, secondary, full, number: found.number };
}

/** Single-line label for subtitles / lists, e.g. `第 15 集 · 番外`. */
export function episodeDisplayName(name: string, index: number): string {
  const label = episodeLabel(name, index);
  return label.secondary ? `${label.primary} · ${label.secondary}` : label.primary;
}
