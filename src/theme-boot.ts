// Applies the persisted appearance (theme / reduced motion / perf mode) before
// the React tree mounts so the first paint already uses the right tokens.
const KEY = 'sleetv:appearance';

interface SavedAppearance {
  theme?: string;
  reduceMotion?: boolean;
  perf?: boolean;
}

try {
  const raw = localStorage.getItem(KEY);
  let saved: SavedAppearance | null = null;
  if (raw) {
    try {
      saved = JSON.parse(raw) as SavedAppearance;
    } catch {
      saved = null;
    }
  }
  const theme =
    saved?.theme === 'light' || saved?.theme === 'deep' || saved?.theme === 'system' ? saved.theme : 'deep';
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolved = theme === 'system' ? (systemDark ? 'deep' : 'light') : theme;
  const html = document.documentElement;
  html.dataset.theme = resolved;
  html.dataset.reduceMotion = saved?.reduceMotion ? 'true' : 'false';
  html.dataset.perf = saved?.perf ? 'true' : 'false';
  html.style.colorScheme = resolved === 'deep' ? 'dark' : 'light';
} catch {
  const html = document.documentElement;
  html.dataset.theme = 'deep';
  html.dataset.reduceMotion = 'false';
  html.dataset.perf = 'false';
  html.style.colorScheme = 'dark';
}
