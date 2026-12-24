#!/usr/bin/env bash
# 安装并启动 Android Spider Host（雷电模拟器），建立 adb forward。
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
ADB="${ADB:-/d/leidian/LDPlayer14/adb.exe}"
SERIAL="${SERIAL:-127.0.0.1:5555}"
PORT="${PORT:-17980}"
TOKEN="${TOKEN:-tk123}"

"$ADB" connect "$SERIAL" >/dev/null 2>&1 || true
"$ADB" -s "$SERIAL" install -r "$HERE/sleettv-spider-host.apk" | tail -1
"$ADB" -s "$SERIAL" shell am force-stop com.sleettv.spiderhost
"$ADB" -s "$SERIAL" shell am start -n com.sleettv.spiderhost/.MainActivity --es token "$TOKEN" --ei port "$PORT" >/dev/null
"$ADB" -s "$SERIAL" forward tcp:"$PORT" tcp:"$PORT"
for i in $(seq 1 20); do
  if python "$HERE/host_client.py" ping >/dev/null 2>&1; then
    echo "host ready on $PORT"
    exit 0
  fi
  sleep 0.5
done
echo "host did not start" >&2
exit 1
