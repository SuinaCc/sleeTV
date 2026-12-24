#!/usr/bin/env bash
# Feasibility PoC for the JVM Spider Host approach.
#   ./run-poc.sh <spider.bin> <workDir>
# Requires: JDK 17 at C:/BuildTools/jdk17 (or JAVA_HOME) and dex2jar at C:/BuildTools/dex2jar.
set -euo pipefail

JAVA_HOME="${JAVA_HOME:-C:/BuildTools/jdk17}"
DEX2JAR_DIR="${DEX2JAR_DIR:-C:/BuildTools/dex2jar}"
SPIDER="${1:?usage: run-poc.sh <spider.bin> <workDir>}"
WORK="${2:?usage: run-poc.sh <spider.bin> <workDir>}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$WORK/classes" "$WORK/guard" "$WORK/cache" "$WORK/files"

# 1) Extract classes.dex (the Guard shell) and convert it to a JVM jar.
python - "$SPIDER" "$WORK/guard/classes.dex" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    open(sys.argv[2], "wb").write(z.read("classes.dex"))
PY
"$JAVA_HOME/bin/java" -version >/dev/null 2>&1
if [ ! -f "$WORK/guard.jar" ]; then
  ( cd "$DEX2JAR_DIR" && "$JAVA_HOME/bin/java" -Xmx1g -cp "lib/*" com.googlecode.dex2jar.tools.Dex2jarCmd -f -o "$(cygpath -w "$WORK/guard.jar")" "$(cygpath -w "$WORK/guard/classes.dex")" )
fi

# 2) Build stubs + driver.
find "$HERE/stubs" "$HERE/src" -name '*.java' | while read -r f; do cygpath -w "$f"; done > "$WORK/sources.txt"
"$JAVA_HOME/bin/javac" -encoding UTF-8 -d "$(cygpath -w "$WORK/classes")" @"$(cygpath -w "$WORK/sources.txt")"

# 3) Run.
"$JAVA_HOME/bin/java" -Dfile.encoding=UTF-8 -cp "$(cygpath -w "$WORK/classes");$(cygpath -w "$WORK/guard.jar")" PocMain "$SPIDER" "$WORK"
