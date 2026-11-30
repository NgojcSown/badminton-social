// ITA-123: header/nav click-through with real selectors (testids main-nav, menu-button, mobile-nav, menu-profile...).
import { createRequire } from "node:module";
const require = createRequire(new URL("../../../apps/web/package.json", import.meta.url).pathname);
const { chromium } = require("@playwright/test");
const BASE = process.env.BASE ?? "http://localhost:3200";
const b = await chromium.launch({ channel: "chrome", headless: true });
let bad = 0;
for (const acct of ["player1", "admin", "owner"])
  for (const locale of ["vi", "en"])
    for (const w of [1280, 375]) {
      const ctx = await b.newContext({
        viewport: { width: w, height: 800 },
        locale: locale === "vi" ? "vi-VN" : "en-US",
      });
      await ctx.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
      const p = await ctx.newPage();
      let errs = [];
      p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 150)));
      p.on("pageerror", (e) => errs.push("pageerror " + e.message));
      p.on(
        "response",
        (r) =>
          r.status() >= 400 &&
          !r.url().endsWith("favicon.ico") &&
          errs.push(`${r.status()} ${r.request().method()} ${r.url().slice(0, 110)}`),
      );
      await p.goto(BASE + "/sign-in");
      await p.waitForTimeout(1500);
      await p.getByTestId("email").fill(`${acct}@test.local`);
      await p.getByTestId("password").fill("Password123!");
      await p.getByTestId("submit").click({ force: true });
      await p.waitForURL((u) => !u.pathname.startsWith("/sign-in"));
      await p.waitForLoadState("networkidle").catch(() => {});
      const visited = [];
      const crash = () =>
        p.evaluate(
          () =>
            !!document.querySelector("nextjs-portal") ||
            !!document.querySelector('[data-testid="route-error"]'),
        );
      const go = async (label, fn) => {
        errs = [];
        try {
          await fn();
          await p.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
          await p.waitForTimeout(400);
          visited.push(
            `${label}->${new URL(p.url()).pathname}${errs.length ? " ERR:" + errs.join(" | ") : ""}${(await crash()) ? " CRASH" : ""}`,
          );
        } catch (e) {
          visited.push(`${label} CLICK-FAIL ${e.message.split("\n")[0].slice(0, 80)}`);
        }
      };
      const menuLinks = ["/feed", "/partners", "/clubs", "/courts", "/tournaments", "/rankings"];
      for (const h of menuLinks)
        await go(h, async () => {
          if (w < 1024) {
            if (
              !(await p
                .getByTestId("mobile-nav")
                .isVisible()
                .catch(() => false))
            )
              await p.getByTestId("menu-button").click();
            await p.locator(`[data-testid="mobile-nav"] a[href="${h}"]`).click();
          } else if (h === "/tournaments" || h === "/rankings") {
            await p.getByTestId("main-nav").getByRole("button").first().click();
            await p
              .getByRole("menuitem")
              .nth(h === "/tournaments" ? 0 : 1)
              .click();
          } else await p.getByTestId("main-nav").locator(`a[href="${h}"]`).click();
        });
      await go("messages", async () => p.locator('header a[href="/messages"]').first().click());
      await go("bell", async () => p.locator('header a[href="/notifications"]').first().click());
      for (const id of [
        "menu-profile",
        "menu-bookings",
        ...(acct === "admin" ? ["menu-admin"] : []),
      ])
        await go(id, async () => {
          await p.locator("header button[aria-haspopup]").last().click();
          await p.getByTestId(id).click({ timeout: 2500 });
        });
      if (acct === "owner")
        await go("owner", async () => {
          await p.locator("header button[aria-haspopup]").last().click();
          await p
            .getByRole("menuitem")
            .filter({ hasText: /Sân của tôi|My courts|owner|Quản lý|Manage/i })
            .first()
            .click({ timeout: 2500 });
        });
      const flagged = visited.filter((v) => /ERR|CRASH|FAIL/.test(v));
      console.log(
        `${acct} ${locale} ${w}: ${visited.length} nav actions, ${flagged.length} flagged`,
      );
      flagged.forEach((f) => console.log("   ", f));
      bad += flagged.length;
      await ctx.close();
    }
await b.close();
console.log("total flagged", bad);
