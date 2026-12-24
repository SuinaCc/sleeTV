#!/usr/bin/env python3
"""Re-apply the dex2jar `fill-array-data` fix to the bundled dex2jar translator.

Upstream dex2jar (2.4 and current master) translates large constant arrays
(`fill-array-data` payloads bigger than 500 bytes) into

    <load target array>; 0; decode_S(hex); 0; size; System.arraycopy

i.e. it copies the freshly decoded data INTO the decoded array and leaves the
target array all zeros. Every big obfuscator string/table array (`short[]` keys
used by fuying/Guard plugins, `byte[]` lookup tables, ...) silently becomes 0.

`tools/dex2jar-fix/IR2JConverter.java` is a patched copy of that class which
reverses the operand order:

    decode_S(hex); 0; <load target array>; 0; size; System.arraycopy

This script compiles the patched class against the bundled d2j jars and
replaces `com/googlecode/d2j/converter/IR2JConverter*.class` inside
`lib/d2j/dex-translator-v2.4.jar`. Idempotent: it records the class hash in
`lib/d2j/.fillarray-fix`.
"""
import hashlib
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JDK = os.environ.get("SLEETV_JDK", r"C:\BuildTools\jdk17")
JAVAC = os.path.join(JDK, "bin", "javac")
JAR = os.path.join(JDK, "bin", "jar")
SRC = os.path.join(ROOT, "tools", "dex2jar-fix", "IR2JConverter.java")
D2J = os.path.join(ROOT, "lib", "d2j")
TARGET_JAR = os.path.join(D2J, "dex-translator-v2.4.jar")
MARKER = os.path.join(D2J, ".fillarray-fix")
CLASSES = [
    "com/googlecode/d2j/converter/IR2JConverter.class",
    "com/googlecode/d2j/converter/IR2JConverter$1.class",
]


def _src_hash():
    with open(SRC, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()[:16]


def patch(verbose=True):
    """Compile IR2JConverter.java and inject it into the dex-translator jar."""
    want = _src_hash()
    if os.path.isfile(MARKER) and os.path.isfile(TARGET_JAR):
        with open(MARKER, "r", encoding="utf-8") as f:
            if f.read().strip() == want:
                if verbose:
                    print(">> dex2jar fix already applied (%s)" % want)
                return
    out = os.path.join(ROOT, "build", "dex2jar-fix")
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out, exist_ok=True)
    cp = os.path.join(D2J, "*")
    cmd = [JAVAC, "-nowarn", "-encoding", "UTF-8", "--release", "8", "-cp", cp, "-d", out, SRC]
    if verbose:
        print(">>", " ".join(cmd))
    r = subprocess.run(cmd)
    if r.returncode != 0:
        sys.exit("failed to compile patched IR2JConverter.java")
    for rel in CLASSES:
        if not os.path.isfile(os.path.join(out, rel)):
            sys.exit("missing compiled class: " + rel)
    # jar uf expects a directory to walk; pass -C per class file to stay exact
    cmd = [JAR, "uf", TARGET_JAR]
    for rel in CLASSES:
        cmd += ["-C", out, rel]
    if verbose:
        print(">>", " ".join(cmd))
    r = subprocess.run(cmd)
    if r.returncode != 0:
        sys.exit("failed to update " + TARGET_JAR)
    with open(MARKER, "w", encoding="utf-8") as f:
        f.write(want)
    if verbose:
        print(">> dex2jar fill-array-data fix applied ->", TARGET_JAR)


if __name__ == "__main__":
    patch()
