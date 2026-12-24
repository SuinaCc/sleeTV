#!/usr/bin/env bash
# 构建 Android Spider Runtime 宿主 APK（Windows + Git Bash）
# 依赖：JDK 17、Android build-tools 34、Android platform-33 android.jar
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE"

JDK_BIN="${JDK_BIN:-/c/BuildTools/jdk17/bin}"
BT="${ANDROID_BUILD_TOOLS:-/c/BuildTools/android/android-14}"
PLATFORM_JAR="${ANDROID_JAR:-/c/BuildTools/android/android-13/android.jar}"
PLATFORM_WIN="$(cygpath -m "$PLATFORM_JAR")"
export JAVA_HOME="${JAVA_HOME:-$(dirname "$JDK_BIN")}"
export PATH="$JDK_BIN:$PATH"

rm -rf build/classes build/dex build/classes.jar build/unsigned.apk build/unaligned.apk build/aligned.apk
mkdir -p build/classes build/dex

echo "== javac"
find src -name '*.java' > build/sources.txt
if ! "$JDK_BIN/javac.exe" -encoding UTF-8 -source 8 -target 8 -Xlint:none \
  -bootclasspath "$PLATFORM_WIN" -d build/classes @build/sources.txt > build/javac.log 2>&1; then
  echo "javac 失败："; cat build/javac.log; exit 1
fi
find build/classes -name '*.class' | wc -l

echo "== d8"
"$JDK_BIN/jar.exe" cf build/classes.jar -C build/classes .
"$BT/d8.bat" --release --lib "$PLATFORM_WIN" --min-api 21 --output build/dex build/classes.jar libs/*.jar > build/d8.log 2>&1 || { echo "d8 失败："; cat build/d8.log; exit 1; }
ls -la build/dex/classes.dex

echo "== aapt2 link"
"$BT/aapt2.exe" link -o build/unsigned.apk -I "$PLATFORM_WIN" \
  --manifest AndroidManifest.xml --min-sdk-version 21 --target-sdk-version 28

echo "== package dex"
python - build/unsigned.apk build/dex/classes.dex build/unaligned.apk "${SPIDER_PLUGIN:-}" <<'PY'
import sys, zipfile, shutil, os
src, dex, dst, plugin = sys.argv[1:5]
shutil.copyfile(src, dst)
with zipfile.ZipFile(dst, 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(dex, 'classes.dex')
    # 把加固插件的 ARM 原生库一并放进 APK：模拟器 / 宿主据此将进程以 ARM 翻译模式启动，
    # Spider 里的 System.load(<ARM .so>) 才能成功。
    if plugin and os.path.exists(plugin):
        pz = zipfile.ZipFile(plugin)
        for name, abi in (('assets/ftyguard_v8.so', 'arm64-v8a'), ('assets/ftyguard_v7.so', 'armeabi-v7a')):
            if name in pz.namelist():
                z.writestr('lib/%s/libftyguard_%s.so' % (abi, 'v8' if 'v8' in name else 'v7'), pz.read(name))
PY

echo "== zipalign"
"$BT/zipalign.exe" -f 4 build/unaligned.apk build/aligned.apk

echo "== sign"
if [ ! -f sleettv-debug.keystore ]; then
  "$JDK_BIN/keytool.exe" -genkeypair -keystore sleettv-debug.keystore -storepass android -keypass android \
    -alias sleettv -keyalg RSA -keysize 2048 -validity 36500 \
    -dname "CN=SleeTV Spider Host, O=SleeTV, C=CN" 2>&1 | tail -2
fi
"$BT/apksigner.bat" sign --ks sleettv-debug.keystore --ks-pass pass:android --key-pass pass:android \
  --out sleettv-spider-host.apk build/aligned.apk > build/sign.log 2>&1 || { echo "签名失败："; cat build/sign.log; exit 1; }
ls -la sleettv-spider-host.apk
