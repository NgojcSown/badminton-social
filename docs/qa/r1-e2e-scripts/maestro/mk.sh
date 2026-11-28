# usage: mk.sh email -> prints token_hash of confirm mail
K=$(sed -n 's/NEXT_PUBLIC_SUPABASE_ANON_KEY=//p' /tmp/qc/fresh/apps/web/.env.local)
curl -s -o /dev/null -X POST "http://127.0.0.1:54321/auth/v1/signup?redirect_to=exp%3A%2F%2F127.0.0.1%3A8081%2F--%2Fauth%2Fconfirm" -H "apikey: $K" -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"Password123!\",\"data\":{\"locale\":\"$2\",\"display_name\":\"MQC $2\"}}"
sleep 2
curl -s "http://127.0.0.1:54324/api/v1/search?query=to:$1" | python3 -c "
import sys,json,urllib.request,re
m=json.load(sys.stdin)['messages'][0]
d=json.load(urllib.request.urlopen('http://127.0.0.1:54324/api/v1/message/'+m['ID'])); print(re.search(r'token_hash=([0-9a-f_a-z]+)&',d['HTML']).group(1))"
