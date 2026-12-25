use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ConfigSourceView {
    pub id: i64,
    pub name: String,
    pub source_type: String,
    pub location: String,
    pub enabled: bool,
    pub sort_order: i64,
    pub parse_status: String,
    pub parse_error: Option<String>,
    pub site_count: i64,
    pub unavailable_site_count: i64,
    pub last_refresh_at: Option<i64>,
    pub tls_risk_acknowledged: bool,
    pub created_at: i64,
    pub live_count: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct SiteView {
    pub id: i64,
    pub config_source_id: i64,
    pub key: String,
    pub name: String,
    pub category_type: String,
    pub api_url: String,
    pub api_type: i64,
    pub searchable: bool,
    pub filterable: bool,
    pub headers_json: String,
    #[serde(default)]
    pub ext: String,
    #[serde(default)]
    pub jar: String,
    #[serde(default)]
    pub spider: String,
    pub android_only_fields_ignored: bool,
    pub available: bool,
    pub unavailable_reason: Option<String>,
    pub enabled: bool,
    pub sort_order: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ParseFailure {
    pub index: usize,
    pub key: String,
    pub name: String,
    pub field: String,
    pub message: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ConfigSourceImportResult {
    pub config_source: ConfigSourceView,
    pub sites: Vec<SiteView>,
    pub failures: Vec<ParseFailure>,
    pub site_count: usize,
    pub unavailable_site_count: usize,
    pub live_count: usize,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct Category {
    pub id: String,
    pub name: String,
    pub pid: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct SiteRef {
    pub source_id: i64,
    pub source_name: String,
    pub site_id: i64,
    pub site_name: String,
    pub item_key: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct MediaItem {
    pub key: String,
    pub site_id: i64,
    pub site_key: String,
    pub site_name: String,
    pub source_id: i64,
    pub source_name: String,
    pub title: String,
    pub year: String,
    pub cover_url: String,
    pub backdrop_url: String,
    pub category: String,
    pub category_id: String,
    pub remarks: String,
    pub area: String,
    pub lang: String,
    pub actor: String,
    pub director: String,
    pub description: String,
    #[serde(default)]
    pub alt_sources: Vec<SiteRef>,
    /// True when the TVBox site returned `vod_tag: folder` / `cover` (click opens a sub-category).
    #[serde(default)]
    pub is_folder: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct Page<T: Serialize> {
    pub items: Vec<T>,
    pub page: u32,
    pub page_size: u32,
    pub total: u64,
    pub page_count: u32,
    pub has_more: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct Episode {
    pub name: String,
    pub url: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct PlayLine {
    pub name: String,
    pub episodes: Vec<Episode>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct Detail {
    // Serializable so detail can be cached on disk across app restarts.
    pub item: MediaItem,
    pub description: String,
    pub lines: Vec<PlayLine>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct SiteSearchStatus {
    pub site_id: i64,
    pub site_key: String,
    pub site_name: String,
    pub source_id: i64,
    pub source_name: String,
    pub status: String,
    pub count: usize,
    pub duration_ms: i64,
    pub message: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct SearchResult {
    pub items: Vec<MediaItem>,
    pub site_status: Vec<SiteSearchStatus>,
    pub total_raw: usize,
    pub total_deduped: usize,
    pub success_site_count: usize,
    pub failed_site_count: usize,
    pub cancelled: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct LiveSourceView {
    pub id: i64,
    pub name: String,
    pub source_type: String,
    pub location: String,
    pub enabled: bool,
    pub group_count: i64,
    pub channel_count: i64,
    pub created_at: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct LiveGroup {
    pub id: i64,
    pub live_source_id: i64,
    pub name: String,
    pub channel_count: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct LiveChannel {
    pub id: i64,
    pub live_source_id: i64,
    pub group_id: i64,
    pub group_name: String,
    pub name: String,
    pub stream_url: String,
    pub tvg_id: String,
    pub logo: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct LiveChannelInput {
    pub name: String,
    pub group: String,
    pub url: String,
    pub tvg_id: String,
    pub logo: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct LiveImportResult {
    pub live_source_id: i64,
    pub name: String,
    pub group_count: usize,
    pub channel_count: usize,
    pub skipped: usize,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct LivePlayback {
    pub channel: LiveChannel,
    pub url: String,
    pub proxy_url: String,
    pub kind: String,
    pub session_id: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct LiveDiagnose {
    pub reason_type: String,
    pub suggestion: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct Favorite {
    pub id: i64,
    pub target_type: String,
    pub source_id: i64,
    pub site_id: i64,
    pub site_key: String,
    pub item_key: String,
    pub title: String,
    pub cover_url: String,
    pub subtitle: String,
    pub extra_json: String,
    pub created_at: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct WatchHistory {
    pub id: i64,
    pub item: MediaItem,
    pub line_index: i64,
    pub line_name: String,
    pub episode_index: i64,
    pub episode_name: String,
    pub url: String,
    pub position_sec: f64,
    pub duration_sec: f64,
    pub status: String,
    pub updated_at: i64,
    pub available: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ProgressInput {
    pub item: MediaItem,
    pub line_index: i64,
    pub line_name: String,
    pub episode_index: i64,
    pub episode_name: String,
    pub url: String,
    pub position_sec: f64,
    pub duration_sec: f64,
    #[serde(default)]
    pub source: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct PlayResolveResult {
    pub url: String,
    pub proxy_url: Option<String>,
    pub kind: String,
    pub session_id: Option<String>,
    pub line_index: usize,
    pub line_name: String,
    pub episode_index: usize,
    pub episode_name: String,
    pub line_count: usize,
    pub episode_count: usize,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ProxyOpenResult {
    pub proxy_url: String,
    pub session_id: String,
    pub expires_at: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct TrustedTarget {
    pub id: i64,
    pub target: String,
    pub scope: String,
    pub note: String,
    pub created_at: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ExternalPlayerProfile {
    pub id: i64,
    pub preset_key: Option<String>,
    pub name: String,
    pub executable_path: String,
    pub resolved_path: String,
    pub args_template: String,
    pub enabled: bool,
    pub is_builtin: bool,
    pub sort_order: i64,
    pub detected: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ExternalPlayerInput {
    pub id: Option<i64>,
    pub name: String,
    pub executable_path: String,
    pub args_template: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ExternalLaunchInput {
    pub url: String,
    #[serde(default)]
    pub proxy_url: Option<String>,
    #[serde(default)]
    pub profile_id: Option<i64>,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub ua: String,
    #[serde(default)]
    pub headers: Option<Value>,
    #[serde(default)]
    pub position_sec: f64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ExternalLaunchResult {
    pub launched: bool,
    pub profile_name: String,
    pub proxy_url: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct PosterResult {
    pub url: String,
    pub asset_path: String,
    pub from_cache: bool,
    pub byte_size: u64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct PosterPurgeResult {
    pub removed_files: usize,
    pub freed_bytes: u64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct Diagnostics {
    pub app_version: String,
    pub os_version: String,
    pub webview2_version: String,
    pub db_path: String,
    pub log_path: String,
    pub data_dir: String,
    pub cache_bytes: u64,
    pub poster_files: usize,
    pub trusted_target_count: i64,
    pub proxy_port: u16,
    pub source_count: i64,
    pub site_count: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct SessionInfo {
    pub session_id: String,
    pub recovered_from_crash: bool,
    pub last_page: String,
    pub started_at: i64,
    pub version: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default)]
pub struct ComplianceStatus {
    pub confirmed: bool,
    pub version: String,
    pub confirmed_at: Option<i64>,
}
