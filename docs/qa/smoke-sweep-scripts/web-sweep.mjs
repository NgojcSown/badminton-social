// ITA-123 web crash/smoke sweep. Usage: node docs/qa/smoke-sweep-scripts/web-sweep.mjs [account ...]
// Needs: prod build served on :3200, local Supabase. Output: docs/qa/evidence/ITA-123/web/{results.json,*.png}
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const require = createRequire(path.join(ROOT, "apps/web/package.json"));
const { chromium } = require("@playwright/test");

const BASE = process.env.BASE ?? "http://localhost:3200";
const PW = "Password123!";
const OUT = path.join(ROOT, "docs/qa/evidence/ITA-123/web");
fs.mkdirSync(OUT, { recursive: true });

const ACCOUNTS = ["anon", "player1", "player2", "admin", "owner"];
const LOCALES = ["vi", "en"];
const VPS = { 1280: { width: 1280, height: 900 }, 375: { width: 375, height: 800 } };

const ID = {
  post: "00131640-c4a3-4226-aabf-1c8aefd26457",
  club: "c1ab0000-0000-4000-8000-000000000001",
  session: "a5e55100-0000-4000-8000-000000000001",
  court: "57ed145a-87f2-47ba-823d-ab632f3f097a",
  ownerCourt: "b00c0000-0000-4000-8000-000000000001",
  ownerCourt2: "04c273f6-2d5b-4977-806a-6157272d847c",
  tour: "f0a70000-0000-4000-8000-000000000001",
  conv: "c0c0c0c0-0000-4000-8000-000000000002",
  payment: "b00e0000-0000-4000-8000-000000000001",
  player2: "22222222-2222-4222-8222-222222222222",
  owner: "77777777-7777-4777-8777-777777777777",
  seed7: "5eed0000-0000-4000-8000-000000000007",
  missing: "99999999-9999-4999-8999-999999999999",
};
// [path, gatedRole?]  gated = only that account is expected to see it (others: redirect/404/403 allowed)
const ROUTES = [
  ["/"],
  ["/sign-in"],
  ["/sign-up"],
  ["/forgot-password"],
  ["/reset-password"],
  ["/onboarding"],
  ["/feed"],
  ["/partners"],
  ["/clubs"],
  [`/clubs/${ID.club}`],
  ["/courts"],
  ["/courts/suggest"],
  [`/courts/${ID.court}`],
  [`/courts/${ID.ownerCourt}`],
  [`/sessions/${ID.session}`],
  ["/tournaments"],
  [`/tournaments/${ID.tour}`],
  ["/rankings"],
  ["/messages"],
  [`/messages/${ID.conv}`],
  ["/notifications"],
  ["/bookings"],
  ["/profile"],
  [`/players/${ID.player2}`],
  [`/players/${ID.seed7}`],
  [`/players/${ID.owner}`],
  [`/pay/checkout?payment=${ID.payment}`],
  [`/pay/checkout?payment=${ID.missing}`],
  ["/pay/checkout"],
  [`/pay/return?payment=${ID.payment}`, "route"],
  [`/pay/return?payment=bad`, "route"],
  [`/auth/confirm`, "route"],
  [`/auth/mobile`, "route"],
  ["/owner", "owner"],
  [`/owner/${ID.ownerCourt}`, "owner"],
  [`/owner/${ID.ownerCourt2}`, "owner"],
  [`/owner/${ID.missing}`, "owner"],
  ["/admin", "admin"],
  ["/admin/payments", "admin"],
  ["/admin/reports", "admin"],
  ["/admin/courts", "admin"],
  ["/admin/courts/new", "admin"],
  [`/admin/courts/${ID.court}`, "admin"],
  ["/admin/court-submissions", "admin"],
  ["/dev/ui"],
  ["/this-page-does-not-exist"],
  [`/posts/${ID.post}`],
  [`/players/not-a-uuid`],
  [`/sessions/${ID.missing}`],
  [`/clubs/${ID.missing}`],
  [`/courts/${ID.missing}`],
  [`/tournaments/${ID.missing}`],
  [`/messages/${ID.missing}`],
];
const GATED_OK = { admin: ["admin"], owner: ["owner"] };
const SKIP_CLICK =
  /dismiss|bỏ qua|hide|ẩn|warn|cảnh báo|\bban\b|khóa|xử lý|remove|gỡ|delete|xo[aá]|sign ?out|log ?out|đăng xuất|pay|thanh toán|refund|ho[aà]n ti[eề]n|submit|gửi|send|cancel|hủy|huỷ|block|chặn|confirm|xác nhận|approve|duyệt|reject|từ chối|follow|theo dõi|like|thích|join|tham gia|book|đặt|save|lưu|publish|đăng bài/i;

const slug = (s) =>
  s
    .replace(/[^a-z0-9]+/gi, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 60);
const results = [];

async function login(browser, email) {
  const ctx = await browser.newContext({ viewport: VPS[1280] });
  const page = await ctx.newPage();
  await page.goto(BASE + "/sign-in");
  await page.waitForLoadState("networkidle");
  await page.getByTestId("email").fill(email);
  await page.getByTestId("password").fill(PW);
  await page.waitForTimeout(1000); // wait for hydration, else the form submits natively and reloads /sign-in?
  await page.getByTestId("submit").click({ force: true });
  await page.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 20000 });
  const state = await ctx.storageState();
  await ctx.close();
  return state;
}

async function sweep(browser, account, locale, vp, state) {
  const ctx = await browser.newContext({
    viewport: VPS[vp],
    locale: locale === "vi" ? "vi-VN" : "en-US",
    ...(state ? { storageState: state } : {}),
  });
  await ctx.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  const page = await ctx.newPage();
  let cur = { route: "-", step: "load" };
  let events = [];
  const ev = (kind, text, extra = {}) => events.push({ kind, text, step: cur.step, ...extra });
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      ev(m.type() === "error" ? "console.error" : "console.warn", m.text().slice(0, 600), {
        loc: m.location().url,
      });
  });
  page.on("pageerror", (e) => ev("pageerror", String(e.message).slice(0, 600)));
  page.on("requestfailed", (r) => {
    const f = r.failure()?.errorText ?? "";
    if (!/ERR_ABORTED/.test(f)) ev("requestfailed", `${r.method()} ${r.url()} ${f}`);
  });
  page.on("response", async (r) => {
    if (r.status() < 400) return;
    let body = "";
    try {
      body = (await r.text()).slice(0, 400);
    } catch {}
    const req = r.request();
    ev("http", `${r.status()} ${req.method()} ${r.url()}`, {
      status: r.status(),
      nav: req.isNavigationRequest(),
      body,
      reqHeaders: r.url().includes("54321")
        ? {
            apikey: !!req.headers()["apikey"],
            auth: (req.headers()["authorization"] ?? "").slice(0, 14),
          }
        : undefined,
    });
  });

  const record = async (route, gated, mainStatus, finalUrl) => {
    const row = { account, locale, vp, route, gated, mainStatus, finalUrl, issues: [], events };
    const denied = gated && gated !== "route" && !GATED_OK[gated]?.includes(account);
    // page health
    let health = {};
    try {
      health = await page.evaluate(() => ({
        overlay: !!document.querySelector("nextjs-portal"),
        routeError: !!document.querySelector('[data-testid="route-error"]'),
        text: (document.body?.innerText ?? "").trim().length,
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
        lang: document.documentElement.lang,
        title: document.title,
        h1: document.querySelector("h1")?.textContent?.slice(0, 80) ?? "",
      }));
    } catch (e) {
      health = { evalError: String(e.message).slice(0, 100) };
    }
    row.health = health;
    const isRoute = gated === "route";
    if (health.overlay) row.issues.push("next-error-overlay");
    if (health.routeError) row.issues.push("error-boundary");
    if (!isRoute && health.text !== undefined && health.text < 15 && !denied)
      row.issues.push("blank");
    if (vp === 375 && health.sw > health.iw + 1)
      row.issues.push(`h-overflow ${health.sw}>${health.iw}`);
    if (health.lang && health.lang !== locale) row.issues.push(`lang=${health.lang}`);
    for (const e of events) {
      if (e.kind === "http" && e.nav && !denied && e.status >= 500)
        row.issues.push(`nav ${e.text}`);
      else if (e.kind === "http" && e.nav && e.status >= 400)
        ((row.notes ??= []), row.notes.push(`nav ${e.text}`));
      else if (e.kind === "http") row.issues.push(e.text);
      else if (e.kind !== "console.warn" || true)
        row.issues.push(`${e.kind}: ${e.text.slice(0, 200)}`);
    }
    if (
      mainStatus >= 400 &&
      !denied &&
      !/not-exist|not-a-uuid|missing|bad/.test(route) &&
      !isRoute &&
      mainStatus >= 500
    )
      row.issues.push(`main ${mainStatus}`);
    if (
      mainStatus === 404 &&
      !denied &&
      /\/(feed|partners|clubs|courts|rankings|messages|notifications|bookings|profile|tournaments)$/.test(
        route,
      )
    )
      row.issues.push("main 404");
    row.status = row.issues.length ? "FAIL" : "PASS";
    if (row.issues.length) {
      row.shot = `${slug(account + "_" + locale + "_" + vp + "_" + route)}.png`;
      try {
        await page.screenshot({ path: path.join(OUT, row.shot), fullPage: false });
      } catch {}
    }
    results.push(row);
    events = [];
  };

  for (const [route, gated] of ROUTES) {
    if (account === "anon" && false) continue;
    cur = { route, step: `goto ${route}` };
    events = [];
    if (process.env.V) console.log(account, locale, vp, route, Date.now() % 1e6);
    let status = 0;
    let finalUrl = "";
    try {
      const resp = await page.goto(BASE + route, { waitUntil: "domcontentloaded", timeout: 30000 });
      status = resp?.status() ?? 0;
      await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(400);
      finalUrl = page.url().replace(BASE, "");
    } catch (e) {
      events.push({ kind: "goto-error", text: String(e.message).split("\n")[0], step: cur.step });
    }
    await record(route, gated, status, finalUrl);

    // cheap interactions (HTML pages only, skip downloads/route handlers)
    if (gated === "route" || status >= 400 || !finalUrl.startsWith(route.split("?")[0])) continue;
    const triggers = await page
      .locator(
        'main button:visible, header button:visible, [aria-haspopup]:visible, summary:visible, [role="tab"]:visible',
      )
      .evaluateAll((els) =>
        els.slice(0, 40).map((e, i) => ({
          i,
          name: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 50),
          type: e.getAttribute("type"),
        })),
      )
      .catch(() => []);
    const ixRoute = `${route} [interactions]`;
    events = [];
    let opened = 0;
    for (const t of triggers) {
      if (opened >= 10) break;
      if (!t.name || SKIP_CLICK.test(t.name) || t.type === "submit") continue;
      cur = { route, step: `click "${t.name}"` };
      const before = page.url();
      try {
        const loc = page
          .locator(
            'main button:visible, header button:visible, [aria-haspopup]:visible, summary:visible, [role="tab"]:visible',
          )
          .nth(t.i);
        await loc.click({ timeout: 2500 });
        opened++;
        await page.waitForTimeout(350);
        const hasOverlay = await page.evaluate(
          () =>
            !!document.querySelector("nextjs-portal") ||
            !!document.querySelector('[data-testid="route-error"]'),
        );
        if (hasOverlay)
          events.push({
            kind: "crash-after-click",
            text: `crash after click "${t.name}"`,
            step: cur.step,
          });
        await page.keyboard.press("Escape");
        if (page.url() !== before) await page.goto(before, { waitUntil: "domcontentloaded" });
        else if (hasOverlay) await page.reload({ waitUntil: "domcontentloaded" });
      } catch (e) {
        // not clickable cheaply: ignore
        if (page.url() !== before)
          await page.goto(before, { waitUntil: "domcontentloaded" }).catch(() => {});
      }
    }
    if (events.length) {
      cur = { route, step: "interactions" };
      await record(ixRoute, gated, status, page.url().replace(BASE, ""));
    } else events = [];
  }

  // header/nav click-through (signed-in only)
  if (account !== "anon") {
    cur = { route: "/feed", step: "nav" };
    events = [];
    await page.goto(BASE + "/feed", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    const hrefs = [
      "/feed",
      "/partners",
      "/clubs",
      "/courts",
      "/tournaments",
      "/rankings",
      "/messages",
      "/notifications",
      "/profile",
      "/bookings",
    ];
    for (const h of hrefs) {
      cur = { route: "/feed", step: `nav click ${h}` };
      try {
        if (vp === 375) {
          const menuBtn = page.locator("header button[aria-expanded]").first();
          if (await menuBtn.isVisible().catch(() => false)) await menuBtn.click({ timeout: 2000 });
        }
        let link = page.locator(`header a[href="${h}"]:visible`).first();
        if (!(await link.count())) {
          // inside Compete / user menu
          const m = page.locator("header [aria-haspopup]:visible");
          const n = await m.count();
          for (let k = 0; k < n && !(await link.count()); k++) {
            await m
              .nth(k)
              .click({ timeout: 2000 })
              .catch(() => {});
            link = page
              .locator(`header a[href="${h}"]:visible, [role="menu"] a[href="${h}"]:visible`)
              .first();
            if (!(await link.count())) await page.keyboard.press("Escape");
          }
        }
        if (await link.count()) {
          await link.click({ timeout: 3000 });
          await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
          await page.waitForTimeout(300);
        } else events.push({ kind: "nav-missing", text: `no header link to ${h}`, step: cur.step });
      } catch (e) {
        events.push({
          kind: "nav-error",
          text: `${h}: ${String(e.message).split("\n")[0].slice(0, 160)}`,
          step: cur.step,
        });
      }
      if (
        await page
          .evaluate(
            () =>
              !!document.querySelector("nextjs-portal") ||
              !!document.querySelector('[data-testid="route-error"]'),
          )
          .catch(() => false)
      )
        events.push({ kind: "crash-after-click", text: `crash after nav ${h}`, step: cur.step });
    }
    // drop "no header link" noise for links which are legitimately not in header at all (informational only)
    await record("[nav click-through]", null, 200, page.url().replace(BASE, ""));
  }
  await ctx.close();
}

const only = process.argv.slice(2);
const accounts = only.length ? only : ACCOUNTS;
const browser = await chromium.launch({ channel: "chrome", headless: true });
await Promise.all(
  accounts.map(async (account) => {
    for (const locale of LOCALES)
      for (const vp of [1280, 375]) {
        if (process.env.ONLY_COMBO && process.env.ONLY_COMBO !== `${locale}-${vp}`) continue;
        try {
          // fresh login per combo: reusing one storageState across contexts made refresh-token rotation revoke the session mid-run
          const state = account === "anon" ? null : await login(browser, `${account}@test.local`);
          await sweep(browser, account, locale, vp, state);
          console.log("done", account, locale, vp);
        } catch (e) {
          console.log("sweep error", account, locale, vp, e.message);
          results.push({
            account,
            locale,
            vp,
            route: "[sweep]",
            status: "FAIL",
            issues: [String(e.message)],
            events: [],
          });
        }
      }
  }),
);
await browser.close();
fs.writeFileSync(
  path.join(
    OUT,
    (only.length ? `results-${only.join("-")}` : "results") +
      (process.env.ONLY_COMBO ? `-${process.env.ONLY_COMBO}` : "") +
      ".json",
  ),
  JSON.stringify(results, null, 2),
);
console.log("rows", results.length, "fail", results.filter((r) => r.status === "FAIL").length);
