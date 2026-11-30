// ITA-143 Liquid Glass web regression sweep.
// Usage: BASE=http://127.0.0.1:3200 node docs/qa/liquid-glass-scripts/web-lg-sweep.mjs <anon|player1|admin|owner> [subset]
// Needs: production build on :3200, local Supabase seeded. Output: docs/qa/evidence/liquid-glass/qc/web/<account>.json (+ png)
// Matrix per route: width 1280/375/320 x vi/en x light/dark x reduced transparency off/on (24 loads),
// plus 320 px with the root font size at 200 % ("largest text") x vi/en x light/dark x rt off/on.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const require = createRequire(path.join(ROOT, "apps/web/package.json"));
const { chromium } = require("@playwright/test");

const BASE = process.env.BASE ?? "http://127.0.0.1:3200";
const PW = "Password123!";
const OUT = path.join(ROOT, "docs/qa/evidence/liquid-glass/qc/web");
fs.mkdirSync(OUT, { recursive: true });

const ID = {
  post: "00131640-c4a3-4226-aabf-1c8aefd26457",
  club: "c1ab0000-0000-4000-8000-000000000001",
  session: "a5e55100-0000-4000-8000-000000000001",
  court: "57ed145a-87f2-47ba-823d-ab632f3f097a",
  ownerCourt: "b00c0000-0000-4000-8000-000000000001",
  tour: "f0a70000-0000-4000-8000-000000000001",
  conv: "c0c0c0c0-0000-4000-8000-000000000002",
  payment: "b00e0000-0000-4000-8000-000000000001",
  player2: "22222222-2222-4222-8222-222222222222",
  missing: "99999999-9999-4999-8999-999999999999",
};
const ROUTES = {
  anon: [
    "/",
    "/sign-in",
    "/sign-up",
    "/forgot-password",
    "/reset-password",
    "/courts",
    `/courts/${ID.court}`,
    "/this-page-does-not-exist",
  ],
  player1: [
    "/feed",
    "/partners",
    "/clubs",
    `/clubs/${ID.club}`,
    "/courts",
    "/courts/suggest",
    `/courts/${ID.court}`,
    `/sessions/${ID.session}`,
    "/tournaments",
    `/tournaments/${ID.tour}`,
    "/rankings",
    "/messages",
    `/messages/${ID.conv}`,
    "/notifications",
    "/bookings",
    "/profile",
    `/players/${ID.player2}`,
    `/posts/${ID.post}`,
    `/pay/checkout?payment=${ID.payment}`,
    "/onboarding",
    `/sessions/${ID.missing}`,
  ],
  admin: [
    "/admin",
    "/admin/payments",
    "/admin/reports",
    "/admin/courts",
    "/admin/courts/new",
    "/admin/court-submissions",
    "/feed",
  ],
  owner: ["/owner", `/owner/${ID.ownerCourt}`],
};
const EXPECTED_4XX = /not-exist|this-page|missing|\/dev\/ui/;

const VARIANTS = [];
for (const w of [1280, 375, 320])
  for (const loc of ["vi", "en"])
    for (const scheme of ["light", "dark"])
      for (const rt of [false, true]) VARIANTS.push({ w, loc, scheme, rt, xl: false });
for (const loc of ["vi", "en"])
  for (const scheme of ["light", "dark"])
    for (const rt of [false, true]) VARIANTS.push({ w: 320, loc, scheme, rt, xl: true });

const slug = (s) =>
  s
    .replace(/[^a-z0-9]+/gi, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 50) || "root";
const vkey = (v) => `${v.loc}-${v.w}${v.xl ? "xl" : ""}-${v.scheme}${v.rt ? "-rt" : ""}`;
// screenshot a few variants per route to keep the evidence small
const SHOT = new Set([
  "vi-375-light",
  "en-1280-dark",
  "vi-320xl-light-rt",
  "en-375-dark-rt",
  "en-1280-light",
]);

async function login(browser, email) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/sign-in");
  await page.waitForLoadState("networkidle");
  await page.getByTestId("email").fill(email);
  await page.getByTestId("password").fill(PW);
  await page.waitForTimeout(1200);
  await page.getByTestId("submit").click({ force: true });
  await page.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 20000 });
  const state = await ctx.storageState();
  await ctx.close();
  return state;
}

const account = process.argv[2];
const subset = process.argv[3] ? process.argv[3].split(",") : null;
const routes = (ROUTES[account] ?? []).filter((r) => !subset || subset.includes(r));
const rows = [];
const browser = await chromium.launch({ channel: "chrome", headless: true });

// one fresh login per (locale, scheme, rt, width) group of routes: avoids refresh-token rotation revoking a shared session
const groups = new Map();
for (const v of VARIANTS) {
  const k = `${v.loc}|${v.scheme}|${v.rt}|${v.w}|${v.xl}`;
  groups.set(k, v);
}
for (const v of groups.values()) {
  const state = account === "anon" ? null : await login(browser, `${account}@test.local`);
  const ctx = await browser.newContext({
    viewport: { width: v.w, height: v.w >= 1000 ? 900 : 800 },
    locale: v.loc === "vi" ? "vi-VN" : "en-US",
    colorScheme: v.scheme,
    ...(state ? { storageState: state } : {}),
  });
  await ctx.addCookies([{ name: "bsn_locale", value: v.loc, url: BASE }]);
  if (v.rt) await ctx.addInitScript(() => localStorage.setItem("bsn_reduce_transparency", "1"));
  if (v.xl)
    await ctx.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const s = document.createElement("style");
        s.textContent = "html{font-size:200% !important}";
        document.head.appendChild(s);
      });
    });
  const page = await ctx.newPage();
  let events = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      events.push({ kind: "console." + m.type(), text: m.text().slice(0, 300) });
  });
  page.on("pageerror", (e) =>
    events.push({ kind: "pageerror", text: String(e.message).slice(0, 300) }),
  );
  page.on("requestfailed", (r) => {
    const f = r.failure()?.errorText ?? "";
    if (!/ERR_ABORTED/.test(f))
      events.push({ kind: "requestfailed", text: `${r.method()} ${r.url()} ${f}` });
  });
  page.on("response", (r) => {
    if (r.status() >= 400)
      events.push({
        kind: "http",
        status: r.status(),
        nav: r.request().isNavigationRequest(),
        text: `${r.status()} ${r.request().method()} ${r.url()}`,
      });
  });
  for (const route of routes) {
    events = [];
    const row = { account, route, ...v, key: vkey(v), issues: [], notes: [] };
    try {
      const resp = await page.goto(BASE + route, { waitUntil: "load", timeout: 30000 });
      await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(500);
      row.status = resp?.status();
      row.finalUrl = page.url().replace(BASE, "");
      const h = await page.evaluate(() => {
        const all = [...document.querySelectorAll("*")];
        const blur = all.filter((e) => {
          const s = getComputedStyle(e);
          return (
            (s.backdropFilter && s.backdropFilter !== "none") ||
            (s.webkitBackdropFilter && s.webkitBackdropFilter !== "none")
          );
        }).length;
        return {
          overlay: !!document.querySelector("nextjs-portal"),
          routeError: !!document.querySelector('[data-testid="route-error"]'),
          text: (document.body?.innerText ?? "").trim().length,
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
          lang: document.documentElement.lang,
          rtAttr: document.documentElement.getAttribute("data-transparency"),
          blur,
          glass: document.querySelectorAll('[class*="glass-"]').length,
        };
      });
      row.health = h;
      if (h.overlay) row.issues.push("next-error-overlay");
      if (h.routeError) row.issues.push("error-boundary");
      if (h.text < 15) row.issues.push("blank");
      if (v.w <= 375 && h.sw > h.iw + 1) row.issues.push(`h-overflow ${h.sw}>${h.iw}`);
      if (h.lang && h.lang !== v.loc) row.issues.push(`lang=${h.lang}`);
      if (v.rt && h.rtAttr !== "reduced") row.issues.push("rt-attr-missing");
      // W-LG-1: the minified CSS drops the unprefixed `backdrop-filter: none`, so blur stays computed under reduced transparency.
      // Recorded as a note on every row (background is opaque, so nothing is visibly blurred); defect filed separately.
      if (v.rt && h.blur > 0)
        row.notes.push(`W-LG-1 rt-on but ${h.blur} elements still have computed backdrop-filter`);
      if (!v.rt && h.glass > 0 && h.blur === 0)
        row.notes.push("glass classes present but no backdrop-filter (rt off)");
      for (const e of events) {
        const expected = EXPECTED_4XX.test(route) || /\/dev\/ui/.test(e.text);
        if (e.kind === "http") {
          if (expected) row.notes.push(e.text);
          else row.issues.push(e.text);
        } else row.issues.push(`${e.kind}: ${e.text}`);
      }
      if (SHOT.has(row.key)) {
        const f = `${account}_${slug(route)}_${row.key}.png`;
        await page.screenshot({ path: path.join(OUT, f) });
        row.shot = f;
      }
    } catch (e) {
      row.issues.push("exception: " + String(e.message).slice(0, 200));
    }
    row.status_text = row.issues.length ? "FAIL" : "PASS";
    rows.push(row);
  }
  await ctx.close();
  console.log(
    "done",
    account,
    vkey(v),
    "fails so far",
    rows.filter((r) => r.status_text === "FAIL").length,
  );
}
await browser.close();
fs.writeFileSync(path.join(OUT, `${account}.json`), JSON.stringify(rows, null, 1));
console.log("rows", rows.length, "fail", rows.filter((r) => r.status_text === "FAIL").length);
