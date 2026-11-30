#!/bin/bash
# usage: pass.sh <cfg-label>   (simulator already in the right appearance/size/language; signed in as player1)
source "$(dirname "$0")/sim.sh"
C=$1; mkdir -p $OUT/$C; O=$OUT/$C
back() { tapid BackButton 1.2; }
tapid BackButton 0.5 >/dev/null; for t in feed find clubs courts messages; do tapid tab-$t 2.5; shot $C/tab-$t; done
tapid tab-feed 1.5
tapid header-bell 2.5; shot $C/notifications; back
tapid header-more 2; shot $C/more
for m in profile rankings tournaments bookings; do tapid more-$m 3; shot $C/more-$m; back; done
echo done $C
tapid BackButton 1
