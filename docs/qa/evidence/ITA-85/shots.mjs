// Usage: node shots.mjs <baseUrl> <outDir>. Run from apps/web (needs @playwright/test).
// Captures the clustered map (default view) and the marker card (Ba Dinh filter) in vi/en at 1280 and 375 px.
import { chromium } from "@playwright/test";
const [base, out] = process.argv.slice(2);
const b = await chromium.launch();
for (const lang of ["vi", "en"]) {
  for (const width of [1280, 375]) {
    const c = await b.newContext({
      viewport: { width, height: width === 375 ? 800 : 900 },
      locale: lang === "vi" ? "vi-VN" : "en-US",
    });
    await c.addCookies([{ name: "bsn_locale", value: lang, url: base }]);
    const p = await c.newPage();
    await p.goto(base + "/sign-in");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("email").fill("player1@test.local");
    await p.getByTestId("password").fill("Password123!");
    await p.getByTestId("submit").click({ force: true });
    await p.waitForURL(/\/feed$/);
    // Sign-in applies the profile language (vi); set the wanted one again before opening the map.
    await c.addCookies([{ name: "bsn_locale", value: lang, url: base }]);
    await p.goto(base + "/courts");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("view-map").click();
    await p.waitForTimeout(1500);
    await p.getByTestId("court-map").scrollIntoViewIfNeeded();
    await p.screenshot({ path: `${out}/map-clusters-${lang}-${width}.png` });
    await p.getByTestId("filter-province").selectOption("01");
    await p.getByTestId("filter-district").selectOption({ index: 1 });
    await p.waitForTimeout(1500);
    await p.getByTestId("map-marker").first().click({ force: true });
    await p.getByTestId("map-card").waitFor();
    await p.getByTestId("court-map").scrollIntoViewIfNeeded();
    await p.waitForTimeout(600);
    await p.screenshot({ path: `${out}/map-card-${lang}-${width}.png` });
    await c.close();
  }
}
await b.close();
