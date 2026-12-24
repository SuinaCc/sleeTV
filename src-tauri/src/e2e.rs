//! End-to-end tests that drive the **real** Tauri command handlers through the
//! mock IPC runtime (`tauri::test`), i.e. the same code path the front-end uses:
//! serde arg decoding -> compliance gate -> DB -> Android Spider Runtime (adb /
//! host RPC) / JS Spider Runtime -> model mapping -> local media proxy.
//!
//! Run (PowerShell/bash, after `adb` + LDPlayer are available):
//!   SLEETV_E2E_CONFIG=<raw fty config file> \
//!   SLEETV_E2E_SITES="韩剧,兔小贝" \
//!   cargo test --lib e2e_runtime_chain -- --ignored --nocapture
//!
//! Optional env:
//!   SLEETV_E2E_DIR        data dir (default: %TEMP%/sp/e2e_data)
//!   SLEETV_E2E_KEYWORD    keyword for the global search step (default: 流浪地球)
//!   SLEETV_E2E_LIFECYCLE  "1" -> exercise stop / status / start / restart at the end
//!   SLEETV_E2E_FRESH      "1" -> wipe the data dir first (cold-start test)

use crate::commands as c;
use crate::core::AppCore;
use serde_json::{json, Value};
use std::io::{Read, Write};
use std::net::TcpStream;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tauri::ipc::{CallbackFn, InvokeBody};
use tauri::test::{get_ipc_response, mock_builder, mock_context, noop_assets, MockRuntime, INVOKE_KEY};
use tauri::webview::InvokeRequest;

struct Harness {
    _app: tauri::App<MockRuntime>,
    webview: tauri::WebviewWindow<MockRuntime>,
}

fn make_harness(core: Arc<AppCore>) -> Harness {
    let app = mock_builder()
        .manage(core)
        .invoke_handler(tauri::generate_handler![
            c::compliance_confirm,
            c::config_source_import,
            c::config_source_list,
            c::site_list,
            c::site_probe,
            c::catalog_categories,
            c::catalog_list,
            c::vod_detail,
            c::catalog_search,
            c::play_resolve,
            c::proxy_session_close,
            c::settings_get,
            c::settings_set,
            c::spider_runtime_status,
            c::spider_runtime_start,
            c::spider_runtime_stop,
            c::spider_runtime_restart,
        ])
        .build(mock_context(noop_assets()))
        .expect("build mock tauri app");
    let webview = tauri::WebviewWindowBuilder::new(&app, "main", Default::default())
        .build()
        .expect("build mock webview");
    Harness { _app: app, webview }
}

fn call(h: &Harness, cmd: &str, args: Value) -> Value {
    let body = if args.is_null() { InvokeBody::default() } else { InvokeBody::Json(args) };
    let req = InvokeRequest {
        cmd: cmd.into(),
        callback: CallbackFn(0),
        error: CallbackFn(1),
        url: "http://tauri.localhost".parse().unwrap(),
        body,
        headers: Default::default(),
        invoke_key: INVOKE_KEY.to_string(),
    };
    match get_ipc_response(&h.webview, req) {
        Ok(b) => b.deserialize::<Value>().unwrap_or(Value::Null),
        Err(e) => json!({ "__ipc_error": e }),
    }
}

fn short(s: &str, n: usize) -> String {
    let t: String = s.chars().take(n).collect();
    if s.chars().count() > n {
        format!("{t}…")
    } else {
        t
    }
}

fn compact(v: &Value) -> String {
    let s = serde_json::to_string(v).unwrap_or_default();
    short(&s, 1400)
}

fn ok_data(v: &Value) -> Option<&Value> {
    if v.get("code").and_then(|x| x.as_u64()) == Some(0) {
        v.get("data")
    } else {
        None
    }
}

fn err_summary(v: &Value) -> Value {
    match v.get("code") {
        Some(_) => json!({
            "code": v.get("code"),
            "message": v.get("message"),
            "meta": v.get("meta"),
        }),
        // Non-Resp payload (e.g. IPC argument/deserialize error) — show it verbatim.
        None => json!({ "ipc_error": v }),
    }
}

/// Raw HTTP GET through sleeTV's local media proxy, checking that the proxied
/// playback URL actually yields media bytes (this is exactly what the player
/// receives as `proxy_url`).
fn probe_proxy(proxy_url: &str) -> Value {
    let Ok(u) = url::Url::parse(proxy_url) else {
        return json!({ "error": "invalid proxy url" });
    };
    let host = u.host_str().unwrap_or("127.0.0.1").to_string();
    let port = u.port().unwrap_or(80);
    let mut path = u.path().to_string();
    if let Some(q) = u.query() {
        path.push('?');
        path.push_str(q);
    }
    let addr = format!("{host}:{port}").parse().ok();
    let Some(addr) = addr else { return json!({ "error": "bad proxy addr" }) };
    let Ok(mut s) = TcpStream::connect_timeout(&addr, Duration::from_secs(5)) else {
        return json!({ "error": "proxy connect failed" });
    };
    let _ = s.set_read_timeout(Some(Duration::from_secs(25)));
    let req = format!("GET {path} HTTP/1.1\r\nHost: {host}:{port}\r\nRange: bytes=0-2047\r\nConnection: close\r\n\r\n");
    if s.write_all(req.as_bytes()).is_err() {
        return json!({ "error": "proxy write failed" });
    }
    let mut buf = vec![0u8; 64 * 1024];
    let mut total = 0usize;
    loop {
        match s.read(&mut buf[total..]) {
            Ok(0) => break,
            Ok(n) => {
                total += n;
                if total >= buf.len() {
                    break;
                }
            }
            Err(_) => break,
        }
    }
    let raw = String::from_utf8_lossy(&buf[..total]).to_string();
    let head_end = raw.find("\r\n\r\n").unwrap_or(0);
    let head = &raw[..head_end];
    let status = head.lines().next().unwrap_or("").to_string();
    let content_type = head
        .lines()
        .find(|l| l.to_ascii_lowercase().starts_with("content-type"))
        .unwrap_or("")
        .trim()
        .to_string();
    let header_bytes = if head_end > 0 { (head_end + 4).min(total) } else { 0 };
    let body = &buf[header_bytes.min(total)..total];
    let body_preview = String::from_utf8_lossy(&body[..body.len().min(48)]).replace(['\r', '\n'], " ");
    json!({
        "http": status,
        "content_type": content_type,
        "body_bytes_read": body.len(),
        "body_preview": body_preview,
    })
}

fn env_str(key: &str, default: &str) -> String {
    std::env::var(key).ok().filter(|s| !s.trim().is_empty()).unwrap_or_else(|| default.to_string())
}

/// Appends every step (full, untruncated JSON) to `SLEETV_E2E_DUMP` when set.
fn dump(label: &str, v: &Value) {
    if let Ok(p) = std::env::var("SLEETV_E2E_DUMP") {
        if !p.trim().is_empty() {
            if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(p.trim()) {
                let _ = writeln!(f, "{}", json!({ "step": label, "value": v }));
            }
        }
    }
}

fn step(cnt: &mut usize, label: &str, v: Value) {
    *cnt += 1;
    println!("\n### STEP {cnt} {label}\n{}", compact(&v));
    dump(label, &v);
    let _ = std::io::stdout().flush();
}

fn run_site_chain(h: &Harness, site_id: i64, key: &str, name: &str, keyword: &str, do_search: bool, cnt: &mut usize) {
    println!("\n========== SITE {key} ({name}) id={site_id} ==========");
    let _ = std::io::stdout().flush();

    // 1. probe
    let t = Instant::now();
    let probe = call(h, "site_probe", json!({ "id": site_id }));
    step(cnt, &format!("[{key}] site_probe ({}ms)", t.elapsed().as_millis()), probe);

    // 2. categories
    let t = Instant::now();
    let cats = call(h, "catalog_categories", json!({ "siteId": site_id }));
    let mut chosen_cat: Option<(String, String)> = None;
    if let Some(arr) = ok_data(&cats).and_then(|d| d.as_array()) {
        let names: Vec<String> = arr
            .iter()
            .take(10)
            .map(|c| format!("{}={}", c.get("id").and_then(|x| x.as_str()).unwrap_or(""), short(c.get("name").and_then(|x| x.as_str()).unwrap_or(""), 14)))
            .collect();
        let mut summary = json!({ "code": cats.get("code"), "count": arr.len(), "first": names });
        if arr.is_empty() {
            summary["message"] = cats.get("message").cloned().unwrap_or(Value::Null);
        }
        step(cnt, &format!("[{key}] catalog_categories ({}ms)", t.elapsed().as_millis()), summary);
        // Prefer a category that looks like a video list over config/login categories.
        let skip = ["配置", "登录", "公告", "公告", "求片", "留言", "说明", "设置", "推送"];
        let pick = arr
            .iter()
            .find(|c| {
                let n = c.get("name").and_then(|x| x.as_str()).unwrap_or("");
                !skip.iter().any(|s| n.contains(s)) && !c.get("id").and_then(|x| x.as_str()).unwrap_or("").is_empty()
            })
            .or_else(|| arr.first());
        if let Some(c) = pick {
            chosen_cat = Some((
                c.get("id").and_then(|x| x.as_str()).unwrap_or("").to_string(),
                c.get("name").and_then(|x| x.as_str()).unwrap_or("").to_string(),
            ));
        }
    } else {
        step(cnt, &format!("[{key}] catalog_categories ({}ms)", t.elapsed().as_millis()), cats);
    }

    // 3. list (mirrors the UI: folder cards open a sub-category, up to 2 levels)
    let mut first_item_key: Option<String> = None;
    if let Some((mut cid, mut cname)) = chosen_cat.clone() {
        for level in 0..3 {
            let t = Instant::now();
            let list = call(h, "catalog_list", json!({ "siteId": site_id, "categoryId": cid, "page": 1, "pageSize": 20 }));
            let label = if level == 0 { format!("cat={cid}/{cname}") } else { format!("folder={cid} L{level}") };
            let Some(d) = ok_data(&list) else {
                step(cnt, &format!("[{key}] catalog_list {label} ({}ms)", t.elapsed().as_millis()), err_summary(&list));
                break;
            };
            let items = d.get("items").and_then(|x| x.as_array()).cloned().unwrap_or_default();
            let is_folder = |it: &Value| it.get("is_folder").and_then(|x| x.as_bool()).unwrap_or(false);
            let folder_count = items.iter().filter(|it| is_folder(it)).count();
            let preview: Vec<Value> = items
                .iter()
                .take(5)
                .map(|it| {
                    json!({
                        "title": short(it.get("title").and_then(|x| x.as_str()).unwrap_or(""), 22),
                        "key": short(it.get("key").and_then(|x| x.as_str()).unwrap_or(""), 40),
                        "folder": is_folder(it),
                        "remarks": short(it.get("remarks").and_then(|x| x.as_str()).unwrap_or(""), 16),
                        "cover": short(it.get("cover_url").and_then(|x| x.as_str()).unwrap_or(""), 48),
                    })
                })
                .collect();
            step(
                cnt,
                &format!("[{key}] catalog_list {label} ({}ms)", t.elapsed().as_millis()),
                json!({
                    "code": 0,
                    "count": items.len(),
                    "folders": folder_count,
                    "page_count": d.get("page_count"),
                    "total": d.get("total"),
                    "has_more": d.get("has_more"),
                    "first": preview,
                }),
            );
            if let Some(it) = items.iter().find(|it| !is_folder(it)) {
                first_item_key = it.get("key").and_then(|x| x.as_str()).map(|s| s.to_string());
                break;
            }
            // Only folder cards on this page: descend into the first folder card.
            let Some(f) = items.iter().find(|it| is_folder(it)) else { break };
            let Some(fk) = f.get("key").and_then(|x| x.as_str()).filter(|s| !s.is_empty()) else { break };
            if level >= 2 {
                break;
            }
            cname = f.get("title").and_then(|x| x.as_str()).unwrap_or("").to_string();
            cid = fk.to_string();
        }
    }

    // 4. detail (+ 5. play_resolve against the detail's owning site/key)
    if let Some(ikey) = first_item_key.clone() {
        let mut play_target: Option<(i64, String)> = None;
        let t = Instant::now();
        let detail = call(h, "vod_detail", json!({ "siteId": site_id, "itemKey": ikey }));
        if let Some(d) = ok_data(&detail) {
            let lines = d.get("lines").and_then(|x| x.as_array()).cloned().unwrap_or_default();
            let lines_preview: Vec<Value> = lines
                .iter()
                .take(4)
                .map(|l| {
                    let eps = l.get("episodes").and_then(|x| x.as_array()).cloned().unwrap_or_default();
                    json!({
                        "line": l.get("name"),
                        "episodes": eps.len(),
                        "ep0": eps.first().map(|e| json!({
                            "name": short(e.get("name").and_then(|x| x.as_str()).unwrap_or(""), 20),
                            "url": short(e.get("url").and_then(|x| x.as_str()).unwrap_or(""), 60),
                        })),
                    })
                })
                .collect();
            // Title-fallback details (e.g. DouDou `msearch:` cards) belong to another site.
            let dsite = d.pointer("/item/site_id").and_then(|x| x.as_i64()).filter(|x| *x > 0).unwrap_or(site_id);
            let dkey = d
                .pointer("/item/key")
                .and_then(|x| x.as_str())
                .filter(|x| !x.is_empty())
                .map(|x| x.to_string())
                .unwrap_or_else(|| ikey.clone());
            step(
                cnt,
                &format!("[{key}] vod_detail key={} ({}ms)", short(&ikey, 28), t.elapsed().as_millis()),
                json!({
                    "code": 0,
                    "title": d.pointer("/item/title"),
                    "detailSiteId": dsite,
                    "detailKey": short(&dkey, 36),
                    "line_count": lines.len(),
                    "lines": lines_preview,
                }),
            );
            if !lines.is_empty() {
                play_target = Some((dsite, dkey));
            }
        } else {
            step(cnt, &format!("[{key}] vod_detail key={} ({}ms)", short(&ikey, 28), t.elapsed().as_millis()), err_summary(&detail));
        }

        // 5. play_resolve (same args the Player uses: detail's site/key when it differs)
        // Same rule as the Player: only switch site/key when the detail came from a fallback site.
        let (psite, pkey) = match play_target {
            Some((ds, dk)) if ds != site_id => (ds, dk),
            _ => (site_id, ikey.clone()),
        };
        let t = Instant::now();
        let play = call(h, "play_resolve", json!({ "siteId": psite, "itemKey": pkey, "lineIndex": 0, "episodeIndex": 0 }));
        dump(&format!("play_full[{key}]"), &play);
        if let Some(d) = ok_data(&play) {
            let url = d.get("url").and_then(|x| x.as_str()).unwrap_or("").to_string();
            let proxy_url = d.get("proxy_url").and_then(|x| x.as_str()).unwrap_or("").to_string();
            let mut summary = json!({
                "code": 0,
                "playSiteId": psite,
                "url": short(&url, 110),
                "kind": d.get("kind"),
                "line": d.get("line_name"),
                "episode": d.get("episode_name"),
                "line_count": d.get("line_count"),
                "episode_count": d.get("episode_count"),
                "has_proxy": !proxy_url.is_empty(),
            });
            if !proxy_url.is_empty() {
                summary["proxy_probe"] = probe_proxy(&proxy_url);
            }
            step(cnt, &format!("[{key}] play_resolve ({}ms)", t.elapsed().as_millis()), summary);
        } else {
            step(cnt, &format!("[{key}] play_resolve ({}ms)", t.elapsed().as_millis()), err_summary(&play));
        }
    } else {
        step(cnt, &format!("[{key}] catalog_list/detail"), json!({ "skipped": "no playable item in list (empty list / folder-only / list error)" }));
    }

    // 6. global search (keyword) — run once per e2e invocation (aggregates all sites)
    if !do_search {
        return;
    }
    let t = Instant::now();
    let search = call(h, "catalog_search", json!({ "keyword": keyword, "page": 1, "pageSize": 8 }));
    dump(&format!("search_full[{key}]"), &search);
    if let Some(d) = ok_data(&search) {
        let items = d.get("items").and_then(|x| x.as_array()).cloned().unwrap_or_default();
        let status = d
            .get("site_status")
            .and_then(|x| x.as_array())
            .and_then(|arr| arr.iter().find(|s| s.get("site_key").and_then(|x| x.as_str()) == Some(key)))
            .cloned();
        let preview: Vec<Value> = items
            .iter()
            .take(5)
            .map(|it| json!({ "site": it.get("site_key"), "title": short(it.get("title").and_then(|x| x.as_str()).unwrap_or(""), 20) }))
            .collect();
        step(
            cnt,
            &format!("[{key}] catalog_search kw={keyword} ({}ms)", t.elapsed().as_millis()),
            json!({
                "code": 0,
                "total_deduped": d.get("total_deduped"),
                "total_raw": d.get("total_raw"),
                "success_site_count": d.get("success_site_count"),
                "failed_site_count": d.get("failed_site_count"),
                "this_site_status": status,
                "top": preview,
            }),
        );
    } else {
        step(cnt, &format!("[{key}] catalog_search kw={keyword} ({}ms)", t.elapsed().as_millis()), err_summary(&search));
    }
}

#[test]
#[ignore]
fn e2e_runtime_chain() {
    let dir = std::env::var("SLEETV_E2E_DIR")
        .map(|s| PathBuf::from(s))
        .unwrap_or_else(|_| std::env::temp_dir().join("sp").join("e2e_data"));
    if env_str("SLEETV_E2E_FRESH", "0") == "1" && dir.exists() {
        let _ = std::fs::remove_dir_all(&dir);
    }
    std::fs::create_dir_all(&dir).expect("create e2e data dir");
    println!("[e2e] data dir = {}", dir.display());
    let cfg_path = env_str("SLEETV_E2E_CONFIG", "");
    assert!(!cfg_path.is_empty(), "set SLEETV_E2E_CONFIG to the raw TVBox config file");
    let keyword = env_str("SLEETV_E2E_KEYWORD", "流浪地球");
    let filters: Vec<String> = env_str("SLEETV_E2E_SITES", "Hanquan,drpy2")
        .split(',')
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();
    let lifecycle = env_str("SLEETV_E2E_LIFECYCLE", "0") == "1";

    let core = AppCore::initialize(dir.clone()).expect("init AppCore");
    let h = make_harness(core.clone());
    let mut cnt = 0usize;

    // --- compliance + runtime lifecycle (start) ---
    let r = call(&h, "compliance_confirm", json!({ "accepted": true }));
    step(&mut cnt, "compliance_confirm", r);

    let t = Instant::now();
    let r = call(&h, "spider_runtime_status", Value::Null);
    step(&mut cnt, "spider_runtime_status (before)", r);

    let t2 = Instant::now();
    let r = call(&h, "spider_runtime_start", Value::Null);
    step(&mut cnt, &format!("spider_runtime_start ({}ms)", t2.elapsed().as_millis()), r);

    let r = call(&h, "spider_runtime_status", Value::Null);
    step(&mut cnt, &format!("spider_runtime_status (after start, +{}ms)", t.elapsed().as_millis()), r);

    // --- import original config ---
    let t = Instant::now();
    let r = call(
        &h,
        "config_source_import",
        json!({
            "sourceType": "local",
            "location": cfg_path,
            "name": "饭太硬(原始配置)",
            "tlsRiskAcknowledged": true,
        }),
    );
    if let Some(d) = ok_data(&r) {
        step(
            &mut cnt,
            &format!("config_source_import ({}ms)", t.elapsed().as_millis()),
            json!({
                "code": 0,
                "source_id": d.pointer("/config_source/id"),
                "name": d.pointer("/config_source/name"),
                "site_count": d.get("site_count"),
                "unavailable_site_count": d.get("unavailable_site_count"),
                "live_count": d.get("live_count"),
                "failures": d.get("failures"),
            }),
        );
    } else {
        step(&mut cnt, &format!("config_source_import ({}ms)", t.elapsed().as_millis()), err_summary(&r));
    }

    // --- site list ---
    let sites_resp = call(&h, "site_list", json!({ "includeDisabled": true }));
    let sites: Vec<Value> = ok_data(&sites_resp).and_then(|d| d.as_array()).cloned().unwrap_or_default();
    let table: Vec<Value> = sites
        .iter()
        .map(|s| {
            json!({
                "id": s.get("id"),
                "key": s.get("key"),
                "api": s.get("api_url"),
                "type": s.get("api_type"),
                "available": s.get("available"),
                "android_only": s.get("android_only_fields_ignored"),
                "reason": s.get("unavailable_reason"),
            })
        })
        .collect();
    dump("site_list_raw", &sites_resp);
    step(&mut cnt, &format!("site_list ({})", sites.len()), json!({ "sites": table }));

    // --- chains for selected sites ---
    // "ALL" -> every site in config order; "#<id>" -> exact site id.
    let filters: Vec<String> = if filters.len() == 1 && filters[0].eq_ignore_ascii_case("ALL") {
        sites
            .iter()
            .filter_map(|s| s.get("id").and_then(|x| x.as_i64()).map(|id| format!("#{id}")))
            .collect()
    } else {
        filters
    };

    for (fi, f) in filters.iter().enumerate() {
        let found = sites.iter().find(|s| {
            if let Some(idf) = f.strip_prefix('#') {
                return s.get("id").and_then(|x| x.as_i64()).map(|x| x.to_string()) == Some(idf.to_string());
            }
            let key = s.get("key").and_then(|x| x.as_str()).unwrap_or("");
            let name = s.get("name").and_then(|x| x.as_str()).unwrap_or("");
            let api = s.get("api_url").and_then(|x| x.as_str()).unwrap_or("");
            let ext = s.get("ext").and_then(|x| x.as_str()).unwrap_or("");
            key == f || key.contains(f.as_str()) || name.contains(f.as_str()) || api.contains(f.as_str()) || ext.contains(f.as_str())
        });
        match found {
            Some(s) => {
                let id = s.get("id").and_then(|x| x.as_i64()).unwrap_or(0);
                let key = s.get("key").and_then(|x| x.as_str()).unwrap_or("").to_string();
                let name = s.get("name").and_then(|x| x.as_str()).unwrap_or("").to_string();
                run_site_chain(&h, id, &key, &name, &keyword, fi == 0, &mut cnt);
            }
            None => {
                step(&mut cnt, &format!("site filter '{f}'"), json!({ "error": "no matching site" }));
            }
        }
    }

    // --- runtime lifecycle: stop -> status -> start -> restart -> status ---
    if lifecycle {
        let t = Instant::now();
        let r = call(&h, "spider_runtime_stop", Value::Null);
        step(&mut cnt, &format!("spider_runtime_stop ({}ms)", t.elapsed().as_millis()), r);
        let r = call(&h, "spider_runtime_status", Value::Null);
        step(&mut cnt, "spider_runtime_status (after stop)", r);

        let t = Instant::now();
        let r = call(&h, "spider_runtime_start", Value::Null);
        step(&mut cnt, &format!("spider_runtime_start (recover, {}ms)", t.elapsed().as_millis()), r);
        let r = call(&h, "spider_runtime_status", Value::Null);
        step(&mut cnt, "spider_runtime_status (after recover)", r);

        let t = Instant::now();
        let r = call(&h, "spider_runtime_restart", Value::Null);
        step(&mut cnt, &format!("spider_runtime_restart ({}ms)", t.elapsed().as_millis()), r);
        let r = call(&h, "spider_runtime_status", Value::Null);
        step(&mut cnt, "spider_runtime_status (after restart)", r);
    }

    println!("\n[e2e] done, steps={cnt}");
}
