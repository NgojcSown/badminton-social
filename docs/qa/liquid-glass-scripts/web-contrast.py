"""ITA-143: reads boxes.json + *-bg.png from web-contrast.mjs and prints WCAG contrast of each header/menu text over its real (blurred) background."""
import json, re, sys, os, statistics
from PIL import Image
D = sys.argv[1] if len(sys.argv) > 1 else "docs/qa/evidence/liquid-glass/qc/contrast"
def lin(c):
    c /= 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
def L(rgb): return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2])
def ratio(a, b):
    la, lb = L(a), L(b); hi, lo = max(la, lb), min(la, lb); return (hi + 0.05) / (lo + 0.05)
rows = json.load(open(os.path.join(D, "boxes.json")))
fails, total, worst = [], 0, {}
for r in rows:
    im = Image.open(os.path.join(D, r["key"] + "-bg.png")).convert("RGB")
    for b in r["boxes"]:
        m = re.match(r"rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)", b["color"])
        if not m: continue
        fg = tuple(int(m[i]) for i in (1, 2, 3)); a = float(m[4]) if m[4] else 1.0
        # header row only, or the avatar menu panel (right-aligned, below the bar); page content text is not under test
        if not (b["y"] < 80 or (r["key"].endswith("-avatar") and b["x"] > im.width - 360 and b["y"] < 420)): continue
        # sample the central 60 % of the box so rounded chips (nav pill, badges) do not pull in the glass around them
        cx, cy, cw, ch = b["x"] + b["w"] * 0.2, b["y"] + b["h"] * 0.2, b["w"] * 0.6, b["h"] * 0.6
        x0, y0 = max(0, int(cx)), max(0, int(cy)); x1, y1 = min(im.width, int(cx + cw) + 1), min(im.height, int(cy + ch) + 1)
        if x1 <= x0 or y1 <= y0: continue
        px = [im.getpixel((x, y)) for x in range(x0, x1, max(1, (x1 - x0) // 12)) for y in range(y0, y1, max(1, (y1 - y0) // 6))]
        # worst pixel for this text colour
        bgs = sorted(px, key=lambda p: ratio(fg, p))
        bg = bgs[0]
        if a < 1: fg = tuple(round(fg[i] * a + bg[i] * (1 - a)) for i in range(3))
        cr = ratio(fg, bg)
        large = b["size"] >= 24 or (b["size"] >= 18.66 and int(b["weight"]) >= 700)
        need = 3.0 if large else 4.5
        total += 1
        k = r["key"]
        if cr < worst.get(k, (99,))[0]: worst[k] = (cr, b["text"])
        if cr < need: fails.append((k, b["text"], round(cr, 2), need, b["color"], bg))
print("text samples", total, "below threshold", len(fails))
for f in fails[:60]: print("FAIL", *f)
print("worst ratio per variant:")
for k, (cr, t) in sorted(worst.items()): print(f"  {k:32s} {cr:5.2f}  '{t}'")
