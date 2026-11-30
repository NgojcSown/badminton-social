import { createRequire } from "node:module";
const { chromium } = createRequire(
  "/Users/ominext/Documents/AI_Repo/IT_Apartment/badminton-social/apps/web/package.json",
)("@playwright/test");
const out =
  "/Users/ominext/Documents/AI_Repo/IT_Apartment/badminton-social/docs/req/05-design/liquid-glass/review/A-web-shell/round2";
const BASE = "http://localhost:3300",
  res = {};
const b = await chromium.launch();
for (const [locale, scheme, w] of [
  ["en", "light", 1280],
  ["vi", "dark", 1280],
  ["en", "light", 375],
  ["vi", "dark", 375],
]) {
  const c = await b.newContext({
    viewport: { width: w, height: w > 600 ? 800 : 812 },
    colorScheme: scheme,
  });
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  const p = await c.newPage();
  for (let a = 0; a < 4; a++) {
    await p.goto(`${BASE}/sign-in`);
    await p.waitForLoadState("networkidle");
    await p.getByLabel(/email/i).fill("player1@test.local");
    await p.locator('input[type="password"]').fill("Password123!");
    await p.locator('button[type="submit"]').click();
    try {
      await p.waitForURL(/\/feed/, { timeout: 15000 });
      break;
    } catch {
      await p.waitForTimeout(4000);
    }
  }
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  await p.goto(`${BASE}/messages/c0c0c0c0-0000-4000-8000-000000000002`);
  await p.waitForLoadState("networkidle");
  await p.getByTestId("block-toggle").click();
  await p.waitForTimeout(500);
  const tag = `${locale}-${w}${scheme === "dark" ? "-dark" : ""}`;
  await p.screenshot({ path: `${out}/dialog-${tag}.png` });
  res[tag] = await p.evaluate(() => {
    const d = document.querySelector('[role="dialog"],[role="alertdialog"]');
    if (!d) return null;
    const s = getComputedStyle(d),
      b = d.getBoundingClientRect();
    const blur = [...document.querySelectorAll("*")]
      .filter((e) => getComputedStyle(e).backdropFilter !== "none")
      .map((e) => (e.getAttribute("role") || e.tagName) + ":" + String(e.className).slice(0, 30));
    return {
      bg: s.backgroundColor,
      bf: s.backdropFilter,
      radius: s.borderRadius,
      rect: [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)],
      blurLayers: blur,
      focus: document.activeElement?.textContent?.trim(),
      inert:
        document.querySelector("main")?.getAttribute("aria-hidden") ??
        document.querySelector("main")?.hasAttribute("inert"),
    };
  });
  await c.close();
}
console.log(JSON.stringify(res, null, 1));
await b.close();
