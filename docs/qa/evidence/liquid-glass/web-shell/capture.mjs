// Usage (from apps/web): BASE=http://127.0.0.1:3210 node ../../docs/qa/evidence/liquid-glass/web-shell/capture.mjs
import { chromium } from "@playwright/test";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const out = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? "http://127.0.0.1:3210";
const browser = await chromium.launch();

async function ctx(locale, scheme, width, reduce) {
  const c = await browser.newContext({
    locale,
    colorScheme: scheme,
    viewport: { width, height: width > 600 ? 800 : 812 },
    reducedMotion: "no-preference",
  });
  const page = await c.newPage();
  await page.goto(`${BASE}/sign-in`);
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/email/i).fill("player1@test.local");
  await page.locator('input[type="password"]').fill("Password123!");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/feed/);
  await page.waitForLoadState("networkidle");
  if (reduce) await page.evaluate(() => localStorage.setItem("bsn_reduce_transparency", "1")), await page.reload();
  await page.waitForLoadState("networkidle");
  return page;
}

for (const locale of ["vi", "en"]) {
  for (const scheme of ["light", "dark"]) {
    for (const width of [1280, 375]) {
      const page = await ctx(locale, scheme, width, false);
      const tag = `${locale}-${width}${scheme === "dark" ? "-dark" : ""}`;
      await page.mouse.wheel(0, 300);
      await page.screenshot({ path: `${out}/shell-${tag}.png` });
      await page.getByTestId("user-menu").click();
      await page.screenshot({ path: `${out}/menu-${tag}.png` });
      await page.context().close();
    }
  }
  const page = await ctx(locale, "light", 1280, true);
  await page.mouse.wheel(0, 300);
  await page.getByTestId("user-menu").click();
  await page.screenshot({ path: `${out}/menu-${locale}-1280-reduced.png` });
  await page.context().close();
}

// Perf: 200 posts scrolled under the glass bar.
const page = await ctx("en", "light", 1280, false);
const result = await page.evaluate(async () => {
  const card = document.querySelector("main article, main li") ;
  const parent = card.parentElement;
  for (let i = 0; i < 200; i++) parent.appendChild(card.cloneNode(true));
  const frames = [];
  let last = performance.now();
  let y = 0;
  const end = performance.now() + 5000;
  await new Promise((res) => {
    const tick = (t) => {
      frames.push(t - last);
      last = t;
      y += 12;
      window.scrollTo(0, y);
      t < end ? requestAnimationFrame(tick) : res();
    };
    requestAnimationFrame(tick);
  });
  const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
  const sorted = [...frames].sort((a, b) => a - b);
  return { frames: frames.length, fpsAvg: 1000 / avg, p95ms: sorted[Math.floor(sorted.length * 0.95)], posts: parent.children.length };
});
console.log(JSON.stringify(result));
await browser.close();
