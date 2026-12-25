mod adapters;
mod cache;
mod commands;
mod core;
#[cfg(test)]
mod e2e;
mod db;
mod jsruntime;
mod error;
mod media;
mod model;
mod net;
mod pan;
mod proxy;
mod scheduler;
mod spider;
mod util;

use core::AppCore;
use std::sync::atomic::Ordering;
use tauri::{Emitter, Manager};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let base = app
                .path()
                .data_dir()
                .unwrap_or_else(|_| std::path::PathBuf::from("."));
            let dir = base.join("SleeTV");
            let core = AppCore::initialize(dir).map_err(|e| -> Box<dyn std::error::Error> { e.into() })?;
            let _ = core.app.set(app.handle().clone());
            // Warm the embedded Guard Runtime + JavaSpider plugins in the background
            // so the first title click is not blocked by JVM/plugin startup.
            let warm = core.clone();
            tauri::async_runtime::spawn(async move {
                spider::prewarm(&warm).await;
            });
            app.manage(core);
            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if commands::ALLOW_CLOSE.load(Ordering::SeqCst) {
                    return;
                }
                api.prevent_close();
                let _ = window.emit("window:close-request", ());
                let w = window.clone();
                let app = window.app_handle().clone();
                tauri::async_runtime::spawn(async move {
                    tokio::time::sleep(std::time::Duration::from_millis(1500)).await;
                    if commands::ALLOW_CLOSE.load(Ordering::SeqCst) {
                        return;
                    }
                    commands::ALLOW_CLOSE.store(true, Ordering::SeqCst);
                    if let Some(core) = app.try_state::<std::sync::Arc<AppCore>>() {
                        core.clean_exit();
                    }
                    let _ = w.close();
                });
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::compliance_status,
            commands::compliance_confirm,
            commands::session_start,
            commands::session_clean_exit,
            commands::window_close_now,
            commands::config_source_import,
            commands::config_source_refresh,
            commands::config_source_list,
            commands::config_source_update,
            commands::config_source_delete,
            commands::config_source_raw_json,
            commands::site_list,
            commands::site_update,
            commands::site_probe,
            commands::catalog_categories,
            commands::catalog_list,
            commands::vod_detail,
            commands::vod_detail_cache_peek,
            commands::vod_detail_cancel,
            commands::play_cache_invalidate,
            commands::scheduler_stats,
            commands::catalog_search,
            commands::catalog_search_cancel,
            commands::live_source_import,
            commands::live_source_list,
            commands::live_source_delete,
            commands::live_source_update,
            commands::live_group_list,
            commands::live_group_update,
            commands::live_channel_list,
            commands::live_channel_switch,
            commands::live_diagnose,
            commands::live_channel_favorite_add,
            commands::live_channel_favorite_remove,
            commands::favorite_list,
            commands::favorite_toggle,
            commands::play_resolve,
            commands::play_progress_save,
            commands::play_report_error,
            commands::history_list,
            commands::history_delete,
            commands::history_clear,
            commands::proxy_session_open,
            commands::proxy_session_close,
            commands::poster_fetch,
            commands::poster_cache_purge,
            commands::external_player_list_profiles,
            commands::external_player_upsert_profile,
            commands::external_player_delete_profile,
            commands::external_player_launch,
            commands::settings_get,
            commands::settings_set,
            commands::trusted_target_list,
            commands::trusted_target_add,
            commands::trusted_target_remove,
            commands::telemetry_export,
            commands::telemetry_track,
            commands::system_diagnostics,
            commands::spider_runtime_status,
            commands::spider_runtime_start,
            commands::spider_runtime_stop,
            commands::spider_runtime_restart,
            pan::pan_provider_list,
            pan::pan_qr_start,
            pan::pan_qr_poll,
            pan::pan_qr_cancel,
            pan::pan_logout,
            pan::pan_save_cookie,
        ])
        .run(tauri::generate_context!())
        .expect("error while running SleeTV");
}
