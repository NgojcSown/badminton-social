#!/usr/bin/env bash
# Concurrency check for play-session slots (ITA-27, acceptance criterion 1).
# 24 players join a 6-slot session at the same moment from separate DB connections, then 4 joined players
# cancel at the same moment. Expect: never more than 6 joined, no lost players, waitlist auto-promotes.
# Needs the local stack (`supabase start`). Usage: supabase/perf/session_join_race.sh [container]
set -euo pipefail
C="${1:-supabase_db_badminton-social}"
psql_() { docker exec -i "$C" psql -U postgres -v ON_ERROR_STOP=1 -At "$@"; }

SID=$(psql_ <<'SQL'
insert into public.play_sessions (host_id, court_id, starts_at, ends_at, max_slots, title)
select '33333333-3333-4333-8333-333333333333'::uuid, (select id from public.courts where status = 'published' limit 1),
       now() + interval '3 days', now() + interval '3 days 2 hours', 6, 'race test'
returning id;
SQL
)
SID=$(echo "$SID" | head -1)
trap 'psql_ -c "delete from public.play_sessions where id = '"'$SID'"'" >/dev/null' EXIT

join_as() { # $1 = user id
  psql_ -q >/dev/null <<SQL
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"$1","role":"authenticated"}', false);
select public.join_session('$SID');
SQL
}
leave_as() {
  psql_ -q >/dev/null <<SQL
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"$1","role":"authenticated"}', false);
select public.leave_session('$SID');
SQL
}

USERS=()
for i in $(seq 1 24); do USERS+=("$(printf '5eed0000-0000-4000-8000-%012d' "$i")"); done

for u in "${USERS[@]}"; do join_as "$u" & done
wait
read -r JOINED WAIT < <(psql_ -F ' ' -c "select count(*) filter (where status='joined'), count(*) filter (where status='waitlist') from public.session_participants where session_id='$SID'")
echo "after join race: joined=$JOINED waitlist=$WAIT"
[ "$JOINED" -eq 6 ] && [ "$WAIT" -eq 18 ] || { echo "FAIL: expected 6 joined / 18 waitlist"; exit 1; }

# 4 joined players cancel concurrently.
LEAVERS=$(psql_ -c "select user_id from public.session_participants where session_id='$SID' and status='joined' order by user_id limit 4")
for u in $LEAVERS; do leave_as "$u" & done
wait
read -r JOINED WAIT < <(psql_ -F ' ' -c "select count(*) filter (where status='joined'), count(*) filter (where status='waitlist') from public.session_participants where session_id='$SID'")
echo "after cancel race: joined=$JOINED waitlist=$WAIT"
[ "$JOINED" -eq 6 ] && [ "$WAIT" -eq 14 ] || { echo "FAIL: expected 6 joined / 14 waitlist after promotions"; exit 1; }
echo "OK: capacity held and the waitlist auto-promoted"
