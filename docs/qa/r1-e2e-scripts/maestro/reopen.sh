source /tmp/qc/maestro/env.sh
xcrun simctl terminate booted host.exp.Exponent >/dev/null 2>&1; xcrun simctl openurl booted "exp://127.0.0.1:8081"; sleep 3; mrun accept >/dev/null; sleep ${1:-18}
