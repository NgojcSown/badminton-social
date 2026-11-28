export JAVA_HOME=/opt/homebrew/opt/openjdk@17 PATH=/opt/homebrew/opt/openjdk@17/bin:/tmp/qc/mtool/maestro/bin:$PATH
cd /tmp/qc/r3m
f=$1; shift
timeout ${T:-400} maestro --device 2AAF5DD9-0673-449A-9E5E-964576C7328A test --test-output-dir /tmp/qc/r3shots/$f "$@" $f.yaml 2>&1 | grep -vE "^\s*$|Debug|maestro cloud|╭|│|╰" | tail -${N:-25}
