// Data shapes mirrored from src-tauri/src/model.rs (snake_case on the wire).

export interface ConfigSourceView {
  id: number;
  name: string;
  source_type: string;
  location: string;
  enabled: boolean;
  sort_order: number;
  parse_status: string;
  parse_error?: string | null;
  site_count: number;
  unavailable_site_count: number;
  last_refresh_at?: number | null;
  tls_risk_acknowledged: boolean;
  created_at: number;
  live_count: number;
}

export interface SiteView {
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
  ext?: string;
  jar?: string;
  spider?: string;
  android_only_fields_ignored: boolean;
  available: boolean;
  unavailable_reason?: string | null;
  enabled: boolean;
  sort_order: number;
}

export interface ParseFailure {
  index: number;
  key: string;
  name: string;
  field: string;
  message: string;
}

export interface ConfigSourceImportResult {
  config_source: ConfigSourceView;
  sites: SiteView[];
  failures: ParseFailure[];
  site_count: number;
  unavailable_site_count: number;
  live_count: number;
}

export interface Category {
  id: string;
  name: string;
  pid: string;
}

export interface SiteRef {
  source_id: number;
  source_name: string;
  site_id: number;
  site_name: string;
  item_key: string;
}

export interface MediaItem {
  key: string;
  site_id: number;
  site_key: string;
  site_name: string;
  source_id: number;
  source_name: string;
  title: string;
  year: string;
  cover_url: string;
  backdrop_url: string;
  category: string;
  category_id: string;
  remarks: string;
  area: string;
  lang: string;
  actor: string;
  director: string;
  description: string;
  alt_sources: SiteRef[];
  /** TVBox `vod_tag: folder/cover`: clicking opens a sub-category instead of a detail page. */
  is_folder?: boolean;
}

export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
  page_count: number;
  has_more: boolean;
}

export interface Episode {
  name: string;
  url: string;
}

export interface PlayLine {
  name: string;
  episodes: Episode[];
}

export interface Detail {
  item: MediaItem;
  description: string;
  lines: PlayLine[];
}

/** Result of `vod_detail_cache_peek`: whatever is cached right now, no network. */
export interface DetailPeek {
  basic: Detail | null;
  detail: Detail | null;
  lines_fresh: boolean;
}

/** Emitted by the backend when a background detail refresh completes. */
export interface VodDetailRefreshedEvent {
  site_id: number;
  item_key: string;
  detail: Detail;
}

export interface SiteSearchStatus {
  site_id: number;
  site_key: string;
  site_name: string;
  source_id: number;
  source_name: string;
  status: string; // success | timeout | error | cancelled
  count: number;
  duration_ms: number;
  message?: string | null;
}

export interface SearchResult {
  items: MediaItem[];
  site_status: SiteSearchStatus[];
  total_raw: number;
  total_deduped: number;
  success_site_count: number;
  failed_site_count: number;
  cancelled: boolean;
}

export interface LiveSourceView {
  id: number;
  name: string;
  source_type: string;
  location: string;
  enabled: boolean;
  group_count: number;
  channel_count: number;
  created_at: number;
}

export interface LiveGroup {
  id: number;
  live_source_id: number;
  name: string;
  channel_count: number;
}

export interface LiveChannel {
  id: number;
  live_source_id: number;
  group_id: number;
  group_name: string;
  name: string;
  stream_url: string;
  tvg_id: string;
  logo: string;
}

export interface LiveImportResult {
  live_source_id: number;
  name: string;
  group_count: number;
  channel_count: number;
  skipped: number;
}

export interface LivePlayback {
  channel: LiveChannel;
  url: string;
  proxy_url: string;
  kind: string;
  session_id?: string | null;
}

export interface LiveDiagnose {
  reason_type: string;
  suggestion: string;
}

export interface Favorite {
  id: number;
  target_type: string;
  source_id: number;
  site_id: number;
  site_key: string;
  item_key: string;
  title: string;
  cover_url: string;
  subtitle: string;
  extra_json: string;
  created_at: number;
}

export interface WatchHistory {
  id: number;
  item: MediaItem;
  line_index: number;
  line_name: string;
  episode_index: number;
  episode_name: string;
  url: string;
  position_sec: number;
  duration_sec: number;
  status: string;
  updated_at: number;
  available: boolean;
}

export interface PlayResolveResult {
  url: string;
  proxy_url?: string | null;
  kind: string; // hls | mp4 | flv | unsupported
  session_id?: string | null;
  line_index: number;
  line_name: string;
  episode_index: number;
  episode_name: string;
  line_count: number;
  episode_count: number;
}

export interface ProxyOpenResult {
  proxy_url: string;
  session_id: string;
  expires_at: number;
}

export interface TrustedTarget {
  id: number;
  target: string;
  scope: string;
  note: string;
  created_at: number;
}

export interface ExternalPlayerProfile {
  id: number;
  preset_key?: string | null;
  name: string;
  executable_path: string;
  resolved_path: string;
  args_template: string;
  enabled: boolean;
  is_builtin: boolean;
  sort_order: number;
  detected: boolean;
}

export interface ExternalPlayerInput {
  id?: number | null;
  name: string;
  executable_path: string;
  args_template: string;
}

export interface ExternalLaunchResult {
  launched: boolean;
  profile_name: string;
  proxy_url?: string | null;
}

export interface PosterResult {
  url: string;
  asset_path: string;
  from_cache: boolean;
  byte_size: number;
}

export interface PosterPurgeResult {
  removed_files: number;
  freed_bytes: number;
}

export interface Diagnostics {
  app_version: string;
  os_version: string;
  webview2_version: string;
  db_path: string;
  log_path: string;
  data_dir: string;
  cache_bytes: number;
  poster_files: number;
  trusted_target_count: number;
  proxy_port: number;
  source_count: number;
  site_count: number;
}

export interface SessionInfo {
  session_id: string;
  recovered_from_crash: boolean;
  last_page: string;
  started_at: number;
  version: string;
}

export interface ComplianceStatus {
  confirmed: boolean;
  version: string;
  confirmed_at?: number | null;
}

export interface ImportProgressEvent {
  config_source_id: number;
  phase: string; // fetch | parse | done
  percent: number;
  request_id?: string | null;
}

export interface SearchChunkEvent {
  request_id: string;
  site_key: string;
  site_name: string;
  status: string;
  count: number;
  done: number;
  total: number;
  /** Items returned by this site, streamed so results render before slower sites finish. */
  items?: MediaItem[];
}

export interface ConfigChangedEvent {
  active_config_source_id: number;
  site_count: number;
  unavailable_site_count: number;
}

// ---------- UI-level types ----------

export type ThemeMode = 'deep' | 'light' | 'system';

/** Content-first sections: 电影 / 剧集 / 动漫. */
export type CollectionKind = 'movie' | 'series' | 'anime' | 'variety';

export interface AppSettings {
  theme: ThemeMode;
  reduce_motion: boolean;
  autoplay: boolean;
  resume_prompt: boolean;
  perf_mode: boolean;
  allow_lan_metadata: boolean;
  default_ua: string;
  view_mode: 'poster' | 'list';
  sidebar_collapsed: boolean;
  active_source_id: number;
  active_site_id: number;
  last_page: string;
}

export type Route =
  | { name: 'home' }
  | { name: 'browse'; siteId: number; categoryId?: string; categoryName?: string }
  | { name: 'collection'; kind: CollectionKind }
  | { name: 'search'; keyword?: string; siteKey?: string }
  | { name: 'detail'; siteId: number; itemKey: string; item?: MediaItem; autoPlay?: boolean }
  | { name: 'live'; channelId?: number }
  | { name: 'favorites'; tab?: 'vod' | 'live' }
  | { name: 'history' }
  | { name: 'pan' }
  | { name: 'sources' }
  | { name: 'settings' };

export interface VodPlayerRequest {
  kind: 'vod';
  item: MediaItem;
  lineIndex: number;
  episodeIndex: number;
  /** Resume position in seconds, 0 to start from the beginning. */
  startPosition: number;
  /** Optional pre-fetched detail so the player can switch lines/episodes immediately. */
  detail?: Detail;
  /** Other known sources of the same work (for in-player 来源 switching). */
  altSources?: SiteRef[];
  /** If true, skip the resume prompt even when startPosition > 0. */
  skipResumePrompt?: boolean;
}

export interface LivePlayerRequest {
  kind: 'live';
  channel: LiveChannel;
}

export type PlayerRequest = VodPlayerRequest | LivePlayerRequest;

export interface ToastItem {
  id: number;
  kind: 'info' | 'success' | 'error';
  message: string;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

export interface SpiderRuntimeStatus {
  enabled: boolean;
  reachable: boolean;
  host_port: number;
  /** Built-in runtime kind, e.g. "guard-jvm" (embedded JVM; no emulator required). */
  runtime?: string;
  java_path?: string | null;
  runtime_dir?: string | null;
  runtime_installed?: boolean;
  runtime_size_mb?: number;
  bundle_size_mb?: number;
  plugins_cached: number;
  host: Record<string, unknown> | null;
  message: string;
}

// ---------------------------------------------------------------------------
// Pan (cloud drive) QR login
// ---------------------------------------------------------------------------

export interface PanProviderStatus {
  provider: string;
  name: string;
  app_name: string;
  hint: string;
  logged_in: boolean;
  /** Unix seconds of the last credential update, 0 when never logged in. */
  updated_at: number;
  account: string;
}

export interface PanQrStart {
  session_id: string;
  provider: string;
  /** Text encoded into the QR code (Quark / UC / Ali). */
  qr_content: string;
  /** Server-rendered QR image as a data URL (Baidu returns PNG directly). */
  qr_image: string;
  message: string;
}

export type PanQrPhase = 'waiting' | 'scanned' | 'expired' | 'error' | 'confirmed';

export interface PanQrPoll {
  state: PanQrPhase | string;
  message: string;
  provider: string;
  providers: PanProviderStatus[];
}
