#!/usr/bin/env python3
"""Test/ops client for the SleeTV Android Spider Host (adb forward tcp:17980)."""
import base64
import hashlib
import json
import os
import socket
import sys
import time

HOST, PORT, TOKEN = "127.0.0.1", 17980, "tk123"


def call(req, timeout=120):
    req = dict(req)
    req["token"] = TOKEN
    data = (json.dumps(req, ensure_ascii=False) + "\n").encode("utf-8")
    s = socket.create_connection((HOST, PORT), timeout=15)
    s.settimeout(timeout)
    try:
        s.sendall(data)
        buf = b""
        while not buf.endswith(b"\n"):
            chunk = s.recv(65536)
            if not chunk:
                break
            buf += chunk
    finally:
        s.close()
    return json.loads(buf.decode("utf-8", "replace"))


def load_plugin(jar_path):
    raw = open(jar_path, "rb").read()
    jar_id = hashlib.sha1(raw).hexdigest()[:16]
    return jar_id, call({"cmd": "load_plugin", "jarId": jar_id, "jarBase64": base64.b64encode(raw).decode()})


def invoke(jar_id, site, api, ext, method, args, timeout=150):
    return call({"cmd": "invoke", "jarId": jar_id, "siteKey": site, "api": api, "ext": ext,
                 "method": method, "args": args}, timeout=timeout)


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "ping"
    if cmd == "ping":
        print(json.dumps(call({"cmd": "ping"}), ensure_ascii=False, indent=1))
    elif cmd == "load":
        jid, r = load_plugin(sys.argv[2])
        print(jid, json.dumps(r, ensure_ascii=False)[:600])
    elif cmd == "invoke":
        jar, site, api, ext, method = sys.argv[2:7]
        args = json.loads(sys.argv[7]) if len(sys.argv) > 7 else []
        r = invoke(jar, site, api, ext, method, args)
        print(json.dumps(r, ensure_ascii=False)[:4000])
