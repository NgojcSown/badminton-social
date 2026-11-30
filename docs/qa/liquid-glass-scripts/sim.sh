#!/bin/bash
# ITA-143 simulator helpers (axe + simctl). Usage: source sim.sh; U=<udid>
U=${U:-2AAF5DD9-0673-449A-9E5E-964576C7328A}
OUT=${OUT:-/tmp/qc/m}
tapid() { axe tap --id "$1" --udid $U >/dev/null 2>&1 || echo "NOTAP $1"; sleep ${2:-1.2}; }
taplabel() { axe tap --label "$1" --udid $U >/dev/null 2>&1 || echo "NOTAP label $1"; sleep ${2:-1.2}; }
tapxy() { axe tap -x $1 -y $2 --udid $U >/dev/null 2>&1; sleep ${3:-1.2}; }
typeid() { axe tap --id "$1" --udid $U >/dev/null 2>&1; sleep 0.5; axe type "$2" --udid $U >/dev/null 2>&1; }
shot() { xcrun simctl io $U screenshot "$OUT/$1.png" >/dev/null 2>&1; }
ids() { axe describe-ui --udid $U 2>/dev/null | python3 -c "
import json,sys
d=json.load(sys.stdin);seen=set()
def w(n):
    for x in (n if isinstance(n,list) else [n]):
        k=(x.get('AXUniqueId'),x.get('AXLabel'))
        if (k[0] or k[1]) and k not in seen: seen.add(k);print(k[0],'|',k[1],'|',int(x['frame']['x']),int(x['frame']['y']),int(x['frame']['width']),int(x['frame']['height']))
        w(x.get('children',[]))
w(d)"; }
