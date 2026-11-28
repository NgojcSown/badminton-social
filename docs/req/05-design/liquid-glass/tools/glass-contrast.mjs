// Verifies the Liquid Glass text-on-glass contrast claims in 04-accessibility.md.
// Run: node docs/req/05-design/liquid-glass/tools/glass-contrast.mjs
const lum = ([r, g, b]) => {
  const f = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [h, l] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (h + 0.05) / (l + 0.05);
};
const over = (tint, a, back) => tint.map((c, i) => Math.round(c * a + back[i] * (1 - a)));
const T = {
  light: {
    fg: [17, 24, 39],
    muted: [75, 85, 99],
    primary: [15, 118, 110],
    danger: [185, 28, 28],
    tint: [255, 255, 255],
    worst: [
      [0, 0, 0],
      [15, 118, 110],
      [255, 255, 255],
      [30, 64, 175],
      [180, 83, 9],
    ],
  },
  dark: {
    fg: [243, 244, 246],
    muted: [156, 163, 175],
    primary: [45, 212, 191],
    danger: [248, 113, 113],
    tint: [22, 31, 49],
    worst: [
      [255, 255, 255],
      [45, 212, 191],
      [0, 0, 0],
      [250, 204, 21],
      [236, 72, 153],
    ],
  },
};
const levels = { clear: 0.4, regular: 0.72, strong: 0.92 };
const rows = [];
for (const [mode, m] of Object.entries(T))
  for (const [lvl, a] of Object.entries(levels)) {
    const out = { mode, lvl, alpha: a };
    for (const k of ["fg", "muted", "primary", "danger"]) {
      out[k] = Math.min(...m.worst.map((bk) => ratio(m[k], over(m.tint, a, bk)))).toFixed(2);
    }
    rows.push(out);
  }
console.table(rows);

// Solid pairs for the new canvas/card/fallback tokens (same 4.5:1 and 3:1 rules as tokens.ts).
const solid = {
  light: {
    canvas: [244, 247, 248],
    card: [255, 255, 255],
    rt: [255, 255, 255],
    fg: [17, 24, 39],
    muted: [75, 85, 99],
    primary: [15, 118, 110],
    pfg: [255, 255, 255],
    control: [107, 114, 128],
    success: [21, 128, 61],
    warning: [180, 83, 9],
    info: [29, 78, 216],
    danger: [185, 28, 28],
  },
  dark: {
    canvas: [8, 13, 24],
    card: [22, 31, 49],
    rt: [30, 41, 62],
    fg: [243, 244, 246],
    muted: [156, 163, 175],
    primary: [45, 212, 191],
    pfg: [4, 47, 46],
    control: [128, 139, 156],
    success: [74, 222, 128],
    warning: [251, 191, 36],
    info: [96, 165, 250],
    danger: [248, 113, 113],
  },
};
const pairs = [
  ["fg", "canvas", 4.5],
  ["muted", "canvas", 4.5],
  ["primary", "canvas", 4.5],
  ["fg", "card", 4.5],
  ["muted", "card", 4.5],
  ["fg", "rt", 4.5],
  ["muted", "rt", 4.5],
  ["primary", "rt", 4.5],
  ["pfg", "primary", 4.5],
  ["control", "canvas", 3],
  ["control", "card", 3],
  ["control", "rt", 3],
  ["success", "card", 4.5],
  ["warning", "card", 4.5],
  ["info", "card", 4.5],
  ["danger", "card", 4.5],
];
const out2 = [];
for (const [mode, m] of Object.entries(solid))
  for (const [a, b, min] of pairs) {
    const r = ratio(m[a], m[b]);
    out2.push({ mode, pair: a + " on " + b, ratio: r.toFixed(2), need: min, pass: r >= min });
  }
console.table(out2);
if (out2.some((r) => !r.pass)) process.exitCode = 1;
