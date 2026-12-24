#!/usr/bin/env python3
"""Tiny client for GuardHost JSON-lines TCP protocol (PoC harness)."""
import base64
import json
import socket
import sys
import time


def call(port, token, req, timeout=60):
    req = dict(req)
    req["token"] = token
    s = socket.create_connection(("127.0.0.1", port), timeout=timeout)
    s.settimeout(timeout)
    s.sendall((json.dumps(req, ensure_ascii=False) + "\n").encode("utf-8"))
    buf = b""
    while not buf.endswith(b"\n"):
        chunk = s.recv(65536)
        if not chunk:
            break
        buf += chunk
    s.close()
    return json.loads(buf.decode("utf-8"))


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 17990
    token = sys.argv[2] if len(sys.argv) > 2 else "poc-token"
    mode = sys.argv[3] if len(sys.argv) > 3 else "smoke"
    if mode == "smoke":
        t0 = time.time()
        print("ping:", call(port, token, {"cmd": "ping"}))
        plugin = open("work/spider.bin", "rb").read()
        b64 = base64.b64encode(plugin).decode()
        t1 = time.time()
        r = call(port, token, {"cmd": "load_plugin", "jarId": "guardpack", "jarBase64": b64}, timeout=120)
        print("load_plugin (%.2fs):" % (time.time() - t1), r)
        for api, ext, method, args in [
            ("csp_HanquanGuard", "", "homeContent", [True]),
            ("csp_HanquanGuard", "", "categoryContent", ["1", "1", True, {}]),
            ("csp_T4Guard", "rfOIzPkSUkANv6AT2prC8aD6+WjK3tPozSUvL572",
             "homeContent", [True]),
        ]:
            t2 = time.time()
            resp = call(port, token, {
                "cmd": "invoke", "jarId": "guardpack", "siteKey": "s-" + api + "-" + str(abs(hash(ext)) % 9999),
                "api": api, "ext": ext, "method": method, "args": args,
            }, timeout=90)
            dt = time.time() - t2
            if resp.get("ok"):
                res = resp.get("data", {}).get("result")
                txt = res if isinstance(res, str) else json.dumps(res, ensure_ascii=False)
                print("%s %s (%.2fs): %d chars -> %s" % (api, method, dt, len(txt or ""), (txt or "")[:220]))
            else:
                print("%s %s (%.2fs) ERROR: %s" % (api, method, dt, resp.get("error")))
        print("stats:", call(port, token, {"cmd": "stats"}))
        print("total %.2fs" % (time.time() - t0))
        print("shutdown:", call(port, token, {"cmd": "shutdown"}))
    elif mode == "invoke":
        api, ext, method = sys.argv[4], sys.argv[5], sys.argv[6]
        args = json.loads(sys.argv[7]) if len(sys.argv) > 7 else []
        resp = call(port, token, {"cmd": "invoke", "jarId": "guardpack", "siteKey": "cli", "api": api, "ext": ext,
                                  "method": method, "args": args}, timeout=120)
        print(json.dumps(resp, ensure_ascii=False)[:1500])


if __name__ == "__main__":
    main()
