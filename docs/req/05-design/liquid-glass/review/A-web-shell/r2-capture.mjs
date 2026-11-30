// Usage (repo root): BASE=http://localhost:3300 node docs/req/05-design/liquid-glass/review/A-web-shell/capture.mjs
import { createRequire } from "node:module";
import { dirname } from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(
  new URL("../../../../../../apps/web/package.json", import.meta.url),
)("@playwright/test");
const out = dirname(fileURLToPath(import.meta.url)) + "/round2";
const BASE = process.env.BASE ?? "http://localhost:3300";
const browser = await chromium.launch();
const report = {};
async function open(locale, scheme, width, reduce) {
  const c = await browser.newContext({
    locale,
    colorScheme: scheme,
    viewport: { width, height: width > 600 ? 800 : 812 },
  });
  const page = await c.newPage();
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  for (let a = 0; a < 4; a++) {
    await page.goto(`${BASE}/sign-in`);
    await page.waitForLoadState("networkidle");
    await page.getByLabel(/email/i).fill("player1@test.local");
    await page.locator('input[type="password"]').fill("Password123!");
    await page.locator('button[type="submit"]').click();
    try {
      await page.waitForURL(/\/feed/, { timeout: 15000 });
      break;
    } catch {
      await page.waitForTimeout(5000);
    }
  }
  await page.waitForLoadState("networkidle");
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  await page.reload();
  await page.waitForLoadState("networkidle");
  if (reduce) {
    await page.evaluate(() => localStorage.setItem("bsn_reduce_transparency", "1"));
    await page.reload();
    await page.waitForLoadState("networkidle");
  }
  return page;
}
const probe = () => {
  const rows = [];
  for (const el of document.querySelectorAll("*")) {
    const s = getComputedStyle(el);
    const bf =
      s.backdropFilter !== "none"
        ? s.backdropFilter
        : (s.webkitBackdropFilter !== "none" && s.webkitBackdropFilter) || "";
    if (bf) {
      const r = el.getBoundingClientRect();
      rows.push({
        tag: el.tagName,
        testid: el.getAttribute("data-testid"),
        role: el.getAttribute("role"),
        cls: String(el.className).slice(0, 80),
        bf,
        bg: s.backgroundColor,
        visible: r.width > 0 && r.height > 0,
        rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
        radius: s.borderRadius,
      });
    }
  }
  return rows;
};
for (const locale of ["vi", "en"])
  for (const scheme of ["light", "dark"])
    for (const width of [1280, 375])
      for (const reduce of [false, true]) {
        if (reduce && scheme === "dark") continue;
        const tag = `${locale}-${width}${scheme === "dark" ? "-dark" : ""}${reduce ? "-rt" : ""}`;
        const page = await open(locale, scheme, width, reduce);
        await page.mouse.wheel(0, 400);
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${out}/shell-${tag}.png` });
        const r = { shellBlur: await page.evaluate(probe) };
        r.cls = await page.evaluate(() => window.__cls);
        r.scrollPadTop = await page.evaluate(
          () => getComputedStyle(document.documentElement).scrollPaddingTop,
        );
        r.header = await page.evaluate(() => {
          const h = document.querySelector("header");
          if (!h) return null;
          const s = getComputedStyle(h),
            b = h.getBoundingClientRect();
          return {
            pos: s.position,
            h: b.height,
            top: b.top,
            bg: s.backgroundColor,
            radius: s.borderRadius,
            shadow: s.boxShadow.slice(0, 120),
            border: s.border,
          };
        });
        // focus order
        await page.evaluate(() => {
          window.scrollTo(0, 0);
          document.body.focus();
        });
        const order = [];
        for (let i = 0; i < 14; i++) {
          await page.keyboard.press("Tab");
          order.push(
            await page.evaluate(() => {
              const e = document.activeElement;
              const s = getComputedStyle(e),
                b = e.getBoundingClientRect();
              return {
                t: (e.getAttribute("aria-label") || e.textContent || e.tagName).trim().slice(0, 28),
                href: e.getAttribute("href"),
                outline:
                  s.outlineStyle +
                  " " +
                  s.outlineWidth +
                  " " +
                  s.outlineColor +
                  " off " +
                  s.outlineOffset,
                shadow: s.boxShadow.slice(0, 60),
                w: Math.round(b.width),
                h: Math.round(b.height),
                top: Math.round(b.top),
              };
            }),
          );
          if (i === 0) await page.screenshot({ path: `${out}/focus-skip-${tag}.png` });
          if (i === 2) await page.screenshot({ path: `${out}/focus-3-${tag}.png` });
        }
        r.focusOrder = order;
        await page.evaluate(() => window.scrollTo(0, 0));
        // nav popover (Thi dau / mobile Menu)
        {
          const trig =
            width > 600
              ? page
                  .getByTestId("main-nav")
                  .getByText(/Thi đấu|Compete/)
                  .first()
              : page.getByTestId("menu-button");
          await trig.click();
          await page.waitForTimeout(400);
          await page.screenshot({ path: `${out}/nav-${tag}.png` });
          r.navPopover = await page.evaluate(() => {
            const m =
              document.querySelector('[role="menu"]') ||
              document.querySelector('[data-testid="mobile-nav"]');
            if (!m) return null;
            const s = getComputedStyle(m),
              b = m.getBoundingClientRect();
            return {
              role: m.getAttribute("role"),
              bg: s.backgroundColor,
              bf: s.backdropFilter,
              rect: [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)],
            };
          });
          await page.keyboard.press("Escape");
          await page.waitForTimeout(200);
        }
        // menu
        await page.getByTestId("user-menu").click();
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${out}/menu-${tag}.png` });
        r.menuBlur = await page.evaluate(probe);
        r.menu = await page.evaluate(() => {
          const m = document.querySelector('[role="menu"]');
          if (!m) return null;
          const s = getComputedStyle(m),
            b = m.getBoundingClientRect();
          const items = [...m.querySelectorAll('[role^="menuitem"]')].map((i) => {
            const r = i.getBoundingClientRect();
            const t = i.querySelector("span,div");
            return {
              t: i.textContent.trim(),
              h: Math.round(r.height),
              w: Math.round(r.width),
              lines: Math.round(r.height / parseFloat(getComputedStyle(i).lineHeight || 20)),
              color: getComputedStyle(i).color,
            };
          });
          return {
            bg: s.backgroundColor,
            radius: s.borderRadius,
            rect: [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)],
            vw: innerWidth,
            items,
            active: document.activeElement?.textContent?.trim().slice(0, 30),
          };
        });
        // keyboard inside menu
        await page.keyboard.press("ArrowDown");
        await page.keyboard.press("Escape");
        await page.waitForTimeout(200);
        r.afterEscapeFocus = await page.evaluate(
          () =>
            document.activeElement?.getAttribute("data-testid") || document.activeElement?.tagName,
        );
        report[tag] = r;
        fs.writeFileSync(`${out}/measurements.json`, JSON.stringify(report, null, 2));
        await page.context().close();
      }
fs.writeFileSync(`${out}/measurements.json`, JSON.stringify(report, null, 2));
await browser.close();
