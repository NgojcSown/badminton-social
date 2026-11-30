# Builds docs/qa/evidence/ITA-123/web-matrix.md from web/results-*.json (run from docs/qa/evidence/ITA-123)
import json,glob,re,collections
rows=[]
for f in glob.glob('web/results-*.json'): rows+=json.load(open(f))
rows=[r for r in rows if r['route']!='[nav click-through]']
order=[]
for r in rows:
    base=r['route'].replace(' [interactions]','')
    if base not in order: order.append(base)
acc_order=['anon','player1','player2','admin','owner']
def classify(issues,route):
    ids=set()
    for i in issues:
        if 'discoverable' in i: ids.add('W-1')
        elif 'mark_conversation_read' in i or 'report_conversation' in i: ids.add('W-2')
        elif 'Worker failed' in i: ids.add('W-3')
        elif i.startswith('nav-missing'): pass
        elif i.startswith('console.error: Failed to load resource'): ids.add('?')
        elif i.startswith('h-overflow'): ids.add('W-OV')
        else: ids.add('OTHER:'+i[:60])
    if '?' in ids:
        ids.discard('?')
        if 'W-1' in ids or 'W-2' in ids: pass
        elif re.search(r'/messages/',route): ids.add('W-2')
        elif route=='/': ids.add('W-4')
        else: ids.add('E')
    return ids
agg=collections.defaultdict(set); notes={}
for r in rows:
    base=r['route'].replace(' [interactions]','')
    agg[(base,r['account'],r['locale'],r['vp'])]|=classify(r['issues'],base)
    if ' [interactions]' not in r['route']: notes[(base,r['account'])]=(r['mainStatus'],r['finalUrl'])
def fmt(s):
    if not s: return 'P'
    real=sorted(x for x in s if x!='E')
    return 'F '+','.join(real) if real else 'E'
out=["# ITA-123 web sweep matrix","",
"Build: production build served on :3200 (snapshot of apps/web/.next taken 2026-11-28 22:48 +07 from a shared working tree), local Supabase, Chrome headless. Cells: `P` = pass (no crash, blank, error overlay, console error/warn, pageerror, >=400 response, or horizontal overflow); `E` = pass, only an expected 4xx on the page itself (not-found, gated route, bad link, /dev/ui is 404 in production by design); `F W-n` = failing (W-1 profiles.discoverable 403 on /partners, W-2 /messages/[id] non-member 403s, W-3 maplibre Worker error, W-4 /favicon.ico 404).",
"Columns: vi/1280, vi/375, en/1280, en/375. 'Final' = HTTP status of the first response and the URL after redirects (anon is redirected to /sign-in?next=...). Gated routes (/owner/*, /admin/*) for the wrong account show the not-found page (E).","",
"| Route | Account | vi 1280 | vi 375 | en 1280 | en 375 | Final (status -> url) |","|---|---|---|---|---|---|---|"]
for base in order:
    for a in acc_order:
        if not any((base,a,l,v) in agg for l in('vi','en') for v in(1280,375)): continue
        cells=[fmt(agg[(base,a,l,v)]) for l,v in(('vi',1280),('vi',375),('en',1280),('en',375))]
        st,fu=notes.get((base,a),('',''))
        out.append(f"| `{base}` | {a} | "+" | ".join(cells)+f" | {st} -> `{fu[:60]}` |")
open('web-matrix.md','w').write("\n".join(out)+"\n")
t=collections.Counter(fmt(s) for s in agg.values()); print(t,len(order),len(agg))
