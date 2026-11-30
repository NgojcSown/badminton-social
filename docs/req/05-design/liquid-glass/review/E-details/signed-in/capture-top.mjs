// BASE=http://localhost:3200 PLAYWRIGHT_BROWSERS_PATH=... node docs/req/05-design/liquid-glass/review/E-details/signed-in/capture.mjs
import { createRequire } from "node:module";
import { dirname } from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(
  new URL("../../../../../../../apps/web/package.json", import.meta.url),
)("@playwright/test");
const out = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? "http://localhost:3200";
const b = await chromium.launch();
const report = [];
const probe = () => {
  const r = [];
  const lum = (c) => {
    const m = c.match(/[\d.]+/g);
    if (!m || (m[3] !== undefined && +m[3] === 0)) return null;
    return (0.2126 * +m[0] + 0.7152 * +m[1] + 0.0722 * +m[2]) / 255;
  };
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  for (const el of document.querySelectorAll("body *")) {
    const s = getComputedStyle(el);
    const bb = el.getBoundingClientRect();
    if (!bb.width || !bb.height || s.visibility === "hidden") continue;
    const tag = el.tagName.toLowerCase();
    const name =
      tag +
      (el.getAttribute("data-testid") ? `[${el.getAttribute("data-testid")}]` : "") +
      (el.className && typeof el.className === "string"
        ? "." + el.className.split(" ").slice(0, 3).join(".")
        : "");
    if (tag === "select" && (s.appearance !== "none" || parseFloat(s.paddingRight) < 28))
      r.push({ k: "select-chevron", name, pr: s.paddingRight, app: s.appearance });
    if (bb.right > innerWidth + 1 || bb.left < -1) {
      if (!el.closest("[class*=overflow]"))
        r.push({ k: "offscreen", name, left: Math.round(bb.left), right: Math.round(bb.right) });
    }
    if (
      ["button", "a", "span", "p", "h1", "h2", "h3", "label"].includes(tag) &&
      el.scrollWidth > el.clientWidth + 2 &&
      ["hidden", "clip"].includes(s.overflowX) &&
      s.textOverflow !== "ellipsis"
    )
      r.push({
        k: "clipped-x",
        name,
        sw: el.scrollWidth,
        cw: el.clientWidth,
        text: el.textContent.trim().slice(0, 40),
      });
    if (s.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1)
      r.push({ k: "ellipsis", name, text: el.textContent.trim().slice(0, 50) });
    if (dark && s.backgroundColor) {
      const l = lum(s.backgroundColor);
      if (l !== null && l > 0.85 && bb.width > 20 && bb.height > 10)
        r.push({
          k: "light-bg-in-dark",
          name,
          bg: s.backgroundColor,
          w: Math.round(bb.width),
          h: Math.round(bb.height),
        });
    }
    if (
      ["button", "a"].includes(tag) &&
      (bb.height < 43.5 || bb.width < 43.5) &&
      !el.closest("p,li > p") &&
      getComputedStyle(el).display !== "inline"
    )
      r.push({
        k: "small-target",
        name,
        w: Math.round(bb.width),
        h: Math.round(bb.height),
        text: el.textContent.trim().slice(0, 30),
      });
    if (tag === "input" && el.type === "checkbox" && s.appearance !== "none")
      r.push({ k: "native-checkbox", name });
  }
  if (document.documentElement.scrollWidth > innerWidth + 1)
    r.push({ k: "h-scroll", sw: document.documentElement.scrollWidth, iw: innerWidth });
  return r;
};
async function login(c, email, locale) {
  const p = await c.newPage();
  for (let a = 0; a < 4; a++) {
    await p.goto(`${BASE}/sign-in`);
    await p.waitForLoadState("networkidle");
    await p.getByLabel(/email/i).fill(email);
    await p.locator('input[type="password"]').fill("Password123!");
    await p.locator('button[type="submit"]').click();
    try {
      await p.waitForURL((u) => !/sign-in/.test(u.pathname), { timeout: 15000 });
      break;
    } catch {
      await p.waitForTimeout(4000);
    }
  }
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  return p;
}
const player = [
  "feed",
  "courts",
  "partners",
  "clubs",
  "tournaments",
  "rankings",
  "bookings",
  "messages",
  "notifications",
  "profile",
  "courts/suggest",
  "onboarding",
];
const admin = [
  "admin",
  "admin/courts",
  "admin/court-submissions",
  "admin/reports",
  "admin/payments",
];
const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
for (const locale of ["en", "vi"])
  for (const scheme of ["light", "dark"])
    for (const w of [1280, 375]) {
      for (const [email, paths] of [
        ["player1@test.local", player],
        ["admin@test.local", admin],
      ]) {
        const c = await b.newContext({
          locale,
          colorScheme: scheme,
          viewport: { width: w, height: 800 },
        });
        await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
        const p = await login(c, email, locale);
        let extra = [];
        for (const path of paths) {
          if (only && !only.includes(path)) continue;
          await p.goto(`${BASE}/${path}`);
          await p.waitForLoadState("networkidle");
          await p.waitForTimeout(400);
          const tag = `${path.replace(/\//g, "_")}-${locale}-${scheme}-${w}`;
          await p.screenshot({ path: `${out}/top/${tag}.png`, fullPage: false });
          report.push({ tag, url: p.url(), findings: await p.evaluate(probe) });
          if (path === "courts")
            extra = await p.$$eval('a[href^="/courts/"]', (a) =>
              a
                .map((x) => x.getAttribute("href"))
                .filter((h) => /\/courts\/[0-9a-f-]{36}$/.test(h))
                .slice(0, 1),
            );
          if (path === "clubs")
            extra.push(
              ...(await p.$$eval('a[href^="/clubs/"]', (a) =>
                a.map((x) => x.getAttribute("href")).slice(0, 1),
              )),
            );
          if (path === "tournaments")
            extra.push(
              ...(await p.$$eval('a[href^="/tournaments/"]', (a) =>
                a.map((x) => x.getAttribute("href")).slice(0, 1),
              )),
            );
        }
        if (email.startsWith("player"))
          for (const h of [...new Set(extra)]) {
            await p.goto(`${BASE}${h}`);
            await p.waitForLoadState("networkidle");
            await p.waitForTimeout(400);
            const tag = `${h
              .slice(1)
              .replace(/\/[0-9a-f-]{36}/, "_id")
              .replace(/\//g, "_")}-${locale}-${scheme}-${w}`;
            await p.screenshot({ path: `${out}/top/${tag}.png`, fullPage: false });
            report.push({ tag, url: p.url(), findings: await p.evaluate(probe) });
          }
        await c.close();
      }
    }
fs.writeFileSync(`${out}/probe-top.json`, JSON.stringify(report, null, 1));
await b.close();
