// ITA-137 screens. Usage (from apps/web, copy of this file in apps/web): BASE=http://127.0.0.1:3200 OUT=<dir> node capture-screens6.mjs
import { chromium } from "@playwright/test";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const out = process.env.OUT ?? dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? "http://127.0.0.1:3200";
const browser = await chromium.launch({ channel: "chrome" });
const OTHER = process.env.OTHER ?? "";
const full = [
  ["profile", "/profile"],
  ["player", `/players/${OTHER}`],
  ["tournaments", "/tournaments"],
];
const single = [
  ["rankings", "/rankings"],
  ["clubs", "/clubs"],
  ["sessions", "/sessions"],
  ["partners", "/partners"],
  ["settings", "/profile"],
  ["admin-reports", "/admin/reports"],
  ["onboarding", "/onboarding"],
];
async function open(locale, scheme, width, email) {
  const c = await browser.newContext({ locale, colorScheme: scheme, viewport: { width, height: width > 600 ? 800 : 812 } });
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  const page = await c.newPage();
  await page.goto(`${BASE}/sign-in`);
  await page.waitForLoadState("networkidle");
  await page.getByLabel(/email/i).fill(email);
  await page.locator('input[type="password"]').fill("Password123!");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/(feed|admin|onboarding)/);
  await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
  return { page, c };
}
async function shot(page, route, name) {
  await page.goto(`${BASE}${route}`);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${name}.png` });
}
for (const locale of ["vi", "en"])
  for (const scheme of ["light", "dark"])
    for (const width of [1280, 375]) {
      const { page, c } = await open(locale, scheme, width, "player1@test.local");
      const tag = `${locale}-${width}${scheme === "dark" ? "-dark" : ""}`;
      for (const [n, r] of full) await shot(page, r, `${n}-${tag}`);
      if (locale === "en" && scheme === "light" && width === 1280) {
        for (const [n, r] of single) if (n !== "admin-reports" && n !== "onboarding") await shot(page, r, `${n}-${tag}`);
      }
      await c.close();
    }
{
  const { page, c } = await open("en", "light", 1280, process.env.ADMIN_EMAIL ?? "admin@test.local");
  await shot(page, "/admin/reports", "admin-reports-en-1280");
  await c.close();
}
await browser.close();
