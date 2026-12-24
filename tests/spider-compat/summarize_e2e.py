#!/usr/bin/env python3
"""Summarizes the end-to-end compatibility run (SLEETV_E2E_DUMP jsonl) into a
per-site compatibility table + JSON.

Usage:
    python summarize_e2e.py <e2e_dump.jsonl> [out_prefix]

Output:
    <out_prefix>.json   machine-readable per-site records
    stdout              markdown table (also written to <out_prefix>.md)

The dump is produced by `cargo test --lib e2e_runtime_chain -- --ignored --nocapture`
with SLEETV_E2E_DUMP set; every line is {"step": label, "value": <command response>}.
"""
import collections
import json
import os
import re
import sys

SKIP_CAT_WORDS = ("配置", "登陆", "登录", "公告", "求片", "留言", "说明", "网盘搜索", "仅支持搜索", "设置", "推送")


def short(s, n=40):
    s = "" if s is None else str(s)
    return s if len(s) <= n else s[: n - 1] + "…"


def load_steps(path):
    steps = []
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if not line:
            continue
        try:
            steps.append(json.loads(line))
        except Exception:
            pass
    return steps


def ok_env(v):
    """Resp envelope success?"""
    return isinstance(v, dict) and v.get("code") == 0


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    dump_path = sys.argv[1]
    out_prefix = sys.argv[2] if len(sys.argv) > 2 else os.path.splitext(dump_path)[0]
    steps = load_steps(dump_path)

    sites = []
    search_full = None
    runtime = {}
    site_steps = collections.OrderedDict()
    for st in steps:
        label, v = st["step"], st["value"]
        if label == "site_list_raw":
            sites = v.get("data") or []
            continue
        if label.startswith("search_full["):
            search_full = v
            continue
        if label.startswith("spider_runtime"):
            runtime[label] = v
            continue
        m = re.match(r"^\[(.+?)\] (\S+?)(?:\s+(.*?))?(?:\s+\(\d+ms\))?$", label)
        if not m:
            continue
        key, kind, extra = m.group(1), m.group(2), m.group(3) or ""
        rec = {"kind": kind, "extra": extra, "value": v}
        site_steps.setdefault(key, []).append(rec)

    search_status_by_site = {}
    if search_full and isinstance(search_full.get("data"), dict):
        for ss in search_full["data"].get("site_status", []):
            search_status_by_site[ss.get("site_id")] = ss

    site_by_id = {s["id"]: s for s in sites}
    records = []
    for s in sites:
        key = s["key"]
        steps_for = site_steps.get(key, [])

        def first(kind):
            for r in steps_for:
                if r["kind"] == kind:
                    return r
            return None

        def all_of(kind):
            return [r for r in steps_for if r["kind"] == kind]

        probe_r = first("site_probe")
        probe = probe_r["value"] if probe_r else None
        pd = (probe or {}).get("data") or {}
        cats_r = first("catalog_categories")
        cats_v = cats_r["value"] if cats_r else None
        list_rs = all_of("catalog_list")
        detail_r = first("vod_detail")
        detail_v = detail_r["value"] if detail_r else None
        play_r = first("play_resolve")
        play_v = play_r["value"] if play_r else None
        skipped_r = first("catalog_list/detail")
        ss = search_status_by_site.get(s["id"])

        api = s.get("api_url", "")
        is_js = api.split("?")[0].lower().endswith(".js")
        runtime_kind = pd.get("runtime") or ("js_spider" if is_js else ("android_spider" if api.startswith(("csp_", "spider_")) else "maccms"))

        # ---- collect structured facts ----
        facts = {
            "id": s["id"],
            "key": key,
            "name": s["name"],
            "api": api,
            "runtime": runtime_kind,
            "searchable": bool(s.get("searchable")),
            "probe": None,
            "categories": None,
            "lists": [],
            "detail": None,
            "play": None,
            "search": None,
        }
        if probe is not None:
            facts["probe"] = {
                "available": bool(pd.get("available")),
                "categories": pd.get("categories"),
                "latency_ms": pd.get("latency_ms"),
                "reason": pd.get("reason") or (probe.get("message") if not ok_env(probe) else None),
                "detail": pd.get("detail"),
            }
        if cats_v is not None:
            if ok_env(cats_v) and "count" in cats_v:
                facts["categories"] = {"ok": True, "count": cats_v.get("count") or 0, "first": cats_v.get("first") or []}
            elif "ipc_error" in cats_v:
                facts["categories"] = {"ok": False, "code": None, "message": "IPC error"}
            else:
                facts["categories"] = {"ok": False, "code": cats_v.get("code"), "message": short(cats_v.get("message"), 120)}
        for lr in list_rs:
            lv = lr["value"]
            if ok_env(lv) and "count" in lv:
                facts["lists"].append({
                    "cat": lr["extra"],
                    "ok": True,
                    "count": lv.get("count") or 0,
                    "folders": lv.get("folders") or 0,
                    "first_title": short(((lv.get("first") or [{}])[0] or {}).get("title"), 22),
                })
            else:
                facts["lists"].append({
                    "cat": lr["extra"],
                    "ok": False,
                    "code": lv.get("code"),
                    "message": short(lv.get("message") or lv.get("ipc_error"), 120),
                })
        if detail_v is not None and "skipped" not in detail_v:
            if ok_env(detail_v) and "line_count" in detail_v:
                facts["detail"] = {
                    "ok": True,
                    "title": short(detail_v.get("title"), 24),
                    "site_id": detail_v.get("detailSiteId"),
                    "key": detail_v.get("detailKey"),
                    "line_count": detail_v.get("line_count") or 0,
                    "lines": [short(l.get("line"), 16) for l in (detail_v.get("lines") or [])[:6]],
                    "episode_counts": [
                        (l.get("episodes") if isinstance(l.get("episodes"), int) else len(l.get("episodes") or []))
                        for l in (detail_v.get("lines") or [])[:6]
                    ],
                }
            else:
                facts["detail"] = {"ok": False, "code": detail_v.get("code"), "message": short(detail_v.get("message") or detail_v.get("ipc_error"), 140)}
        if play_v is not None:
            if ok_env(play_v) and "kind" in play_v:
                pp = play_v.get("proxy_probe") or {}
                facts["play"] = {
                    "ok": True,
                    "url": short(play_v.get("url"), 120),
                    "kind": play_v.get("kind"),
                    "line": play_v.get("line"),
                    "episode": short(play_v.get("episode"), 24),
                    "line_count": play_v.get("line_count"),
                    "episode_count": play_v.get("episode_count"),
                    "play_site_id": play_v.get("playSiteId"),
                    "has_proxy": play_v.get("has_proxy"),
                    "proxy_http": pp.get("http"),
                    "proxy_content_type": pp.get("content_type"),
                    "proxy_body_bytes": pp.get("body_bytes_read"),
                    "proxy_body_preview": short(pp.get("body_preview"), 40),
                }
            else:
                facts["play"] = {
                    "ok": False,
                    "code": play_v.get("code"),
                    "message": short(play_v.get("message") or play_v.get("ipc_error"), 160),
                    "meta": play_v.get("meta"),
                }
        if skipped_r is not None and detail_v is None:
            facts["skipped"] = skipped_r["value"].get("skipped")
        if ss is not None:
            facts["search"] = {
                "status": ss.get("status"),
                "count": ss.get("count"),
                "duration_ms": ss.get("duration_ms"),
                "message": short(ss.get("message"), 100),
            }

        verdict, note = classify(facts, site_by_id)
        facts["verdict"] = verdict
        facts["note"] = note
        records.append(facts)

    # ---- write outputs ----
    with open(out_prefix + ".json", "w", encoding="utf-8") as f:
        json.dump({"records": records, "search_full": search_full, "runtime": runtime}, f, ensure_ascii=False, indent=1)

    counts = collections.Counter(r["verdict"] for r in records)
    lines = []
    lines.append("| # | 站点 | 名称 | 运行时 | 首页/分类 | 列表 | 详情(线路/集) | 播放解析 | 代理流探测 | 搜索 | 结论 | 说明 |")
    lines.append("|---|---|---|---|---|---|---|---|---|---|---|---|")
    for r in records:
        pr = r.get("probe") or {}
        home = "✓ %s 类" % pr.get("categories") if pr.get("available") else "✗ " + short(pr.get("reason"), 20)
        if r["runtime"] == "js_spider":
            rt = "JS(drpy2)"
        elif r["runtime"] == "android_spider":
            rt = "Android Spider"
        else:
            rt = r["runtime"]
        lists = r.get("lists") or []
        if lists:
            l0 = lists[-1]
            lst = ("✓ %d 条" % l0["count"]) if l0.get("ok") else ("✗ " + short(l0.get("message"), 18))
            if len(lists) > 1 and l0.get("ok"):
                lst = "✓ 文件夹→%d 条" % l0["count"]
        else:
            lst = "—"
        d = r.get("detail")
        if d:
            if d.get("ok"):
                eps = "/".join(str(x) for x in d.get("episode_counts", [])[:3])
                det = "✓ %d 线(%s集)" % (d.get("line_count", 0), eps) if d.get("line_count") else "✗ 0 线"
            else:
                det = "✗ " + short(d.get("message"), 18)
        else:
            det = "—"
        p = r.get("play")
        if p:
            if p.get("ok"):
                pl = "✓ %s" % (p.get("kind") or "")
                if p.get("line"):
                    pl += "·" + short(p.get("line"), 8)
            else:
                pl = "✗ " + short(p.get("message"), 22)
        else:
            pl = "—"
        if p and p.get("ok"):
            http = p.get("proxy_http") or ""
            ct = p.get("proxy_content_type") or ""
            if not p.get("has_proxy"):
                pp = "无代理(%s)" % (p.get("kind") or "-")
            elif "200" in http or "206" in http:
                pp = "%s %s %sB" % (http.split(" ", 1)[1] if " " in http else http, short(ct.split(":", 1)[-1].strip(), 22), p.get("proxy_body_bytes"))
            else:
                pp = "✗ " + short(http, 24)
        else:
            pp = "—"
        sr = r.get("search")
        if not r["searchable"]:
            se = "未启用"
        elif sr:
            se = ("✓ %d" % sr["count"]) if sr["status"] == "success" else ("✗ " + short(sr.get("message") or sr["status"], 14))
        else:
            se = "—"
        lines.append("| %d | %s | %s | %s | %s | %s | %s | %s | %s | %s | **%s** | %s |" % (
            r["id"], short(r["key"], 10), short(r["name"], 14), rt, home, lst, det, pl, pp, se, r["verdict"], short(r.get("note"), 46)
        ))
    md = "\n".join(lines) + "\n\n## 结论统计\n\n" + "\n".join("- `%s`: %d" % (k, v) for k, v in counts.most_common()) + "\n"
    with open(out_prefix + ".md", "w", encoding="utf-8") as f:
        f.write(md)
    print(md)


def classify(f, site_by_id):
    pr = f.get("probe")
    if pr is None:
        return "not_run", ""
    if not pr.get("available"):
        reason = pr.get("reason") or ""
        if "class_not_found" in reason or "未找到类" in reason:
            return "init_failed", "加固插件中不存在该类（配置里的 csp_XPathGuard 在 spider.bin 中无对应类）"
        if "超时" in reason or "timed out" in reason.lower():
            return "probe_timeout", "首页接口超时（运行时/源站无响应）"
        if "Spider 返回了空结果" in reason:
            return "home_empty", "homeContent 返回空串（源站无数据/接口失效）"
        return "probe_failed", reason[:46]

    cats = f.get("categories")
    if cats and not cats.get("ok"):
        if "超时" in (cats.get("message") or ""):
            return "categories_timeout", "homeContent 再次调用超时"
        return "categories_failed", cats.get("message", "")

    any_list_ok = any(l.get("ok") for l in f.get("lists", []))
    any_list_items = any(l.get("ok") and l.get("count", 0) > 0 for l in f.get("lists", []))
    search_note = ""
    sr = f.get("search")
    if sr and sr.get("status") == "success" and sr.get("count"):
        search_note = "；搜索可用（关键词命中 %d 条）" % sr["count"]
    if not any_list_items:
        if cats and cats.get("ok") and cats.get("count") == 1 and f.get("detail") is None and f.get("play") is None:
            # screenshot-style "仅支持搜索" source: the single category is just a hint card
            if sr and sr.get("status") == "success" and sr.get("count"):
                return "search_only_ok", "仅搜索源：分类为提示卡，搜索得到 %d 条" % sr["count"]
            return "search_only", "仅搜索源：本关键词无结果" + ("（" + short(sr.get("message") or sr.get("status"), 20) + "）" if sr and sr.get("status") != "success" else "")
        if not f.get("lists"):
            return "list_skipped", "列表未执行（分类为空/超时）"
        if any_list_ok:
            l0 = [l for l in f["lists"] if l.get("ok")][0]
            return "list_empty", "列表返回 0 条（%s）" % short(l0.get("cat"), 20)
        l0 = [l for l in f["lists"] if not l.get("ok")][0]
        if "空结果" in (l0.get("message") or ""):
            return "list_empty", "categoryContent 返回空结果"
        return "list_failed", short(l0.get("message"), 46)

    d = f.get("detail")
    if d is None:
        if f.get("skipped"):
            return "list_only", "列表有数据但未取到条目：" + str(f["skipped"])[:36]
        return "list_only", "列表正常但未进入详情"
    if not d.get("ok"):
        msg = d.get("message") or ""
        if "空结果" in msg:
            return "detail_empty", "detailContent 返回空（源站拒绝/需 Cookie/接口失效）"
        if "Expected BEGIN_OBJECT" in msg:
            return "config_card", "配置/登录卡片站点（详情返回非标准 JSON）"
        return "detail_failed", msg[:46]
    if d.get("line_count", 0) == 0:
        return "detail_no_lines", "detailContent 无播放线路"

    p = f.get("play")
    if p is None:
        return "no_play_step", "详情有线路但未执行播放解析"
    if not p.get("ok"):
        msg = p.get("message") or ""
        meta = p.get("meta") or {}
        if "未扫码" in msg or "扫码" in msg or "登录" in msg:
            return "need_login", "站点需要扫码登录/授权后才能取流"
        if "内网地址" in msg or (meta.get("target") == "127.0.0.1"):
            return "host_proxy_required", "返回 CatVod owner 本地代理地址（do=hg 等），需宿主实现对应代理协议"
        if "magnet" in msg or meta.get("reason") == "scheme":
            return "magnet_only", "仅返回磁力链（协议不被播放器接受）"
        if "未返回播放地址" in msg:
            return "no_play_url", msg.replace("Spider 未返回播放地址", "播放接口无地址")[:46]
        if "空结果" in msg:
            return "player_empty", "playerContent 返回空串"
        if "超时" in msg:
            return "player_timeout", "playerContent 超时"
        return "player_failed", msg[:46]

    # play ok
    kind = p.get("kind") or ""
    play_site = p.get("play_site_id") or f["id"]
    via = ""
    if play_site != f["id"]:
        other = site_by_id.get(play_site) or {}
        via = "；片单卡片由「%s」提供播放" % short(other.get("name"), 12)
    if kind == "unsupported":
        url = p.get("url") or ""
        if ".flv" in url.lower() or ":flv" in url:
            return "playable_external_flv", "解析到真实 FLV 直播流；内置播放器不支持 FLV（可外部播放器/换线路）" + via
        return "play_unsupported_kind", "播放地址格式不被内置播放器支持" + via
    http = p.get("proxy_http") or ""
    ct = (p.get("proxy_content_type") or "").split(":", 1)[-1].strip()
    if not p.get("has_proxy"):
        return "no_proxy_session", "已解析地址但未生成代理会话" + via
    if "200" in http or "206" in http:
        low = ct.lower()
        if "text/html" in low:
            return "sniff_page", "播放地址是直播/网页地址，需 WebView 嗅探（内置播放器不能直接播）" + via
        if "text/plain" in low or "json" in low:
            return "proxy_non_media", "代理返回非媒体内容（%s）" % short(ct, 20) + via
        if "502" in http or "504" in http:
            return "proxy_upstream_timeout", "代理取流上游超时" + via
        return "playable", ("片单卡片经「%s」播放" % short((site_by_id.get(play_site) or {}).get("name"), 12) if via else "") + via.replace("；片单卡片由", "")
    if not http:
        return "proxy_not_probed", "未探测代理流" + via
    if "502" in http or "504" in http:
        return "proxy_upstream_timeout", "代理取流上游超时（%s）" % short(p.get("proxy_body_preview"), 20) + via
    return "proxy_failed", "代理取流失败（%s）" % short(http, 24) + via


if __name__ == "__main__":
    main()
