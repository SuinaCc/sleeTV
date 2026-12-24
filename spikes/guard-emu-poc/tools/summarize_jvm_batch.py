#!/usr/bin/env python3
"""Summarize JVM batch results for Guard spiders (spikes/guard-emu-poc)."""
import json
import sys
from collections import Counter
from urllib.parse import urlparse, parse_qs, unquote


def num(v):
    return v if isinstance(v, int) else 0


def is_throw(v):
    return isinstance(v, str) and (v.startswith("throw:") or v.startswith("fail:"))


def classify(r):
    home = num(r.get("home"))
    cat = num(r.get("category"))
    play = r.get("player")
    detail = r.get("detail")
    if is_throw(r.get("init")):
        return "init_failed"
    if home == 0:
        if num(r.get("search")) > 0:
            return "search_only_ok"
        return "home_empty"
    if cat == 0:
        return "list_empty"
    if not detail or detail == 0:
        return "detail_empty"
    if isinstance(play, str) and (play.startswith("throw:") or play in ("empty", "non_json")):
        return "player_empty"
    if isinstance(play, str) and play.startswith("magnet:"):
        return "magnet_only"
    if isinstance(play, str) and play:
        return "play_resolved"
    return "no_player"


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "work/jvm_batch_results.jsonl"
    rows = [json.loads(l) for l in open(path, encoding="utf-8") if l.strip()]
    for r in rows:
        r["verdict"] = classify(r)
    c = Counter(r["verdict"] for r in rows)
    print(f"sites={len(rows)}")
    for k, v in c.most_common():
        print(f"  {k}: {v}")
    print()
    print(f"{'key':<10} {'cls':<12} {'init':<4} {'home':>4} {'cat':>4} {'detail':<14} {'player':<60} verdict")
    for r in rows:
        cls = (r.get("cls") or "-").split(".")[-1]
        play = str(r.get("player") or "")
        if len(play) > 58:
            play = play[:55] + "..."
        print(f"{r.get('key',''):<10} {cls:<12} {str(r.get('init'))[:4]:<4} {str(r.get('home')):>4} {str(r.get('category')):>4} {str(r.get('detail')):<14} {play:<60} {r['verdict']}")


if __name__ == "__main__":
    main()
