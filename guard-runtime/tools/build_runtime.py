#!/usr/bin/env python3
"""Build the sleeTV Guard Runtime (offline packaging helper).

Outputs:
  guard-runtime/dist/guard-host.jar   shim + HideUtils bridge + GuardHost/GuardUnpacker
  guard-runtime/dist/lib/**.jar       unidbg / okhttp / gson / dex2jar dependencies
  guard-runtime/dist/jre/             jlink minimal Java 17 runtime (java.base, java.logging, java.xml, jdk.unsupported)
  guard-runtime/dist/version.txt      content hash used by sleeTV to refresh its extracted copy
  src-tauri/resources/guard-runtime.zip   zip of dist/ embedded into sleeTV.exe

Requirements: JDK 17 at %SLEETV_JDK% (default C:\\BuildTools\\jdk17), Python 3.9+.
Run from anywhere:  python guard-runtime/tools/build_runtime.py
"""
import hashlib
import os
import shutil
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.path.dirname(ROOT)
JDK = os.environ.get("SLEETV_JDK", r"C:\BuildTools\jdk17")
JAVAC = os.path.join(JDK, "bin", "javac")
JAR = os.path.join(JDK, "bin", "jar")
JLINK = os.path.join(JDK, "bin", "jlink")
BUILD = os.path.join(ROOT, "build")
DIST = os.path.join(ROOT, "dist")
ZIP_OUT = os.path.join(REPO, "src-tauri", "resources", "guard-runtime.zip")
JRE_MODULES = "java.base,java.logging,java.management,jdk.unsupported,jdk.zipfs,jdk.crypto.ec"


def run(cmd, cwd=None):
    print(">>", " ".join(cmd))
    r = subprocess.run(cmd, cwd=cwd or ROOT)
    if r.returncode != 0:
        sys.exit("command failed: %s" % cmd[0])


def javac(cp, out_dir, files):
    os.makedirs(out_dir, exist_ok=True)
    argfile = os.path.join(BUILD, "javac_%s.txt" % hashlib.md5((";".join(files)).encode()).hexdigest()[:8])
    with open(argfile, "w", encoding="utf-8") as f:
        for p in files:
            f.write('"%s"\n' % p.replace("\\", "/"))
    run([JAVAC, "-encoding", "UTF-8", "-nowarn", "-cp", cp, "-d", out_dir, "@" + argfile])


def find_java(dir_name, exts=(".java",)):
    out = []
    for base, _, names in os.walk(os.path.join(ROOT, dir_name)):
        for n in sorted(names):
            if n.endswith(exts):
                out.append(os.path.join(base, n))
    return out


def lib_jars(sub=""):
    d = os.path.join(ROOT, "lib", sub) if sub else os.path.join(ROOT, "lib")
    return [os.path.join(d, n) for n in sorted(os.listdir(d)) if n.endswith(".jar")]


def jlink_jre(out_dir):
    print(">> jlink ->", out_dir)
    run([JLINK, "--add-modules", JRE_MODULES, "--strip-debug", "--no-header-files", "--no-man-pages",
         "--compress=2", "--output", out_dir])


def zip_tree(src_dir, zip_path):
    os.makedirs(os.path.dirname(zip_path), exist_ok=True)
    tmp = zip_path + ".tmp"
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for base, dirs, files in os.walk(src_dir):
            dirs.sort()
            for n in sorted(files):
                full = os.path.join(base, n)
                rel = os.path.relpath(full, src_dir).replace("\\", "/")
                zf.write(full, rel)
    os.replace(tmp, zip_path)


def main():
    # 0) make sure the bundled dex2jar carries the fill-array-data fix
    #    (large constant arrays used to be translated with reversed arraycopy)
    import patch_dex2jar
    patch_dex2jar.patch()
    shutil.rmtree(BUILD, ignore_errors=True)
    os.makedirs(BUILD, exist_ok=True)
    classes = os.path.join(BUILD, "classes")
    os.makedirs(classes, exist_ok=True)

    compile_only_json = os.path.join(ROOT, "lib-compile", "json.jar")
    base_libs = [os.path.join(ROOT, "lib", n) for n in
                 ["gson.jar", "okhttp-3.14.9.jar", "okio-1.17.2.jar"]]
    cp_shim = ";".join([compile_only_json] + base_libs)
    cp_full = ";".join([compile_only_json] + lib_jars() + lib_jars("d2j"))

    # 1) android / dalvik / catvod shims
    javac(cp_shim, classes, find_java("shim-src") + find_java("shim-src-gen"))

    # 2) Guard native bridge (unidbg-backed HideUtils implementation)
    javac(classes + ";" + cp_full, classes, [os.path.join(ROOT, "src", "com", "github", "catvod", "spider", "DexNativeBridge.java")])

    # 3) HideUtils.class with Dalvik-only method names
    run([sys.executable, os.path.join(ROOT, "tools", "gen_hideutils.py"), classes])

    # 4) Guard host + unpacker
    javac(classes + ";" + cp_full, classes, [
        os.path.join(ROOT, "src", "com", "sleettv", "guardhost", "GuardUnpacker.java"),
        os.path.join(ROOT, "src", "com", "sleettv", "guardhost", "Pkcs7CompatProvider.java"),
        os.path.join(ROOT, "src", "com", "sleettv", "guardhost", "GuardHost.java"),
    ])

    # 5) assemble dist
    shutil.rmtree(DIST, ignore_errors=True)
    os.makedirs(DIST, exist_ok=True)
    run([JAR, "cf", os.path.join(DIST, "guard-host.jar"), "-C", classes, "."])

    # 5b) Tiny boot-classpath jar holding only the JCE PKCS7 padding alias Spis.
    # SunJCE's provider loader is the bootstrap loader, which can only see
    # -Xbootclasspath/a entries; putting the whole guard-host.jar there would
    # hide the -cp libraries (org.json etc.) from GuardHost itself.
    import zipfile

    pkg_dir = os.path.join(classes, "com", "sleettv", "guardhost")
    compat = sorted(n for n in os.listdir(pkg_dir) if n.startswith("Pkcs7CompatProvider") and n.endswith(".class"))
    with zipfile.ZipFile(os.path.join(DIST, "pkcs7-compat.jar"), "w", zipfile.ZIP_DEFLATED) as zf:
        for n in compat:
            zf.write(os.path.join(pkg_dir, n), "com/sleettv/guardhost/" + n)

    os.makedirs(os.path.join(DIST, "lib", "d2j"), exist_ok=True)
    for p in lib_jars():
        shutil.copy2(p, os.path.join(DIST, "lib", os.path.basename(p)))
    for p in lib_jars("d2j"):
        shutil.copy2(p, os.path.join(DIST, "lib", "d2j", os.path.basename(p)))

    jre_dir = os.path.join(ROOT, "jre")
    if not os.path.isfile(os.path.join(jre_dir, "bin", "java.exe")):
        if os.path.isdir(jre_dir):
            shutil.rmtree(jre_dir)
        jlink_jre(jre_dir)
    shutil.copytree(jre_dir, os.path.join(DIST, "jre"))

    # 6) version marker (content hash of what affects runtime behaviour)
    h = hashlib.sha256()
    for base, dirs, files in os.walk(DIST):
        dirs.sort()
        for n in sorted(files):
            full = os.path.join(base, n)
            h.update(os.path.relpath(full, DIST).replace("\\", "/").encode())
            with open(full, "rb") as f:
                while True:
                    chunk = f.read(1 << 20)
                    if not chunk:
                        break
                    h.update(chunk)
    version = h.hexdigest()[:16]
    with open(os.path.join(DIST, "version.txt"), "w", encoding="utf-8") as f:
        f.write(version + "\n")

    # 7) zip for embedding into sleeTV.exe
    zip_tree(DIST, ZIP_OUT)

    total = sum(os.path.getsize(os.path.join(b, n)) for b, _, fs in os.walk(DIST) for n in fs)
    print("dist size: %.1f MB, zip: %.1f MB (%s)" % (total / 1048576.0, os.path.getsize(ZIP_OUT) / 1048576.0, version))
    print("zip ->", ZIP_OUT)


if __name__ == "__main__":
    main()
