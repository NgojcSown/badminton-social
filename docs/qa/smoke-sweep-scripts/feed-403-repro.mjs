// ITA-123: reproduce console errors / 4xx on /feed as player1 (vi + en, 1280 + 375). Logs every >=400 response with body.
import { createRequire } from "node:module";
const require = createRequire(new URL("../../../apps/web/package.json", import.meta.url).pathname);
const { chromium } = require("@playwright/test");
const BASE = process.env.BASE ?? "http://localhost:3200";
const b = await chromium.launch({ channel: "chrome", headless: true });
for (const email of ["player1@test.local"])
  for (const locale of ["vi", "en"])
    for (const w of [1280, 375]) {
      const ctx = await b.newContext({
        viewport: { width: w, height: 800 },
        locale: locale === "vi" ? "vi-VN" : "en-US",
      });
      await ctx.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
      const p = await ctx.newPage();
      const log = (...a) => console.log(`[${locale} ${w}]`, ...a);
      p.on(
        "console",
        (m) =>
          (m.type() === "error" || m.type() === "warning") &&
          log("console." + m.type(), m.text().slice(0, 300), m.location().url),
      );
      p.on("pageerror", (e) => log("pageerror", e.message));
      p.on("response", async (r) => {
        if (r.status() < 400 && !r.url().includes("/auth/")) return;
        const q = r.request();
        let body = "";
        try {
          body = (await r.text()).slice(0, 500);
        } catch {}
        log(
          "HTTP",
          r.status(),
          q.method(),
          r.url(),
          "body=",
          body,
          "req.auth=",
          (q.headers()["authorization"] ?? "").slice(0, 20),
          "postData=",
          (q.postData() ?? "").slice(0, 200),
        );
      });
      await p.goto(BASE + "/sign-in");
      await p.waitForLoadState("networkidle");
      await p.getByTestId("email").fill(email);
      await p.getByTestId("password").fill("Password123!");
      log("--- submit sign-in");
      await p.waitForTimeout(800);
      await p.getByTestId("submit").click({ force: true });
      await p.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 20000 });
      await p.waitForLoadState("networkidle").catch(() => {});
      log("--- after login at", p.url());
      for (let i = 0; i < 2; i++) {
        log(`--- goto /feed #${i + 1}`);
        await p.goto(BASE + "/feed");
        await p.waitForLoadState("networkidle").catch(() => {});
        await p.waitForTimeout(2000);
        for (let k = 0; k < 4; k++) {
          await p.mouse.wheel(0, 1500);
          await p.waitForTimeout(500);
        }
      }
      await ctx.close();
    }
await b.close();
