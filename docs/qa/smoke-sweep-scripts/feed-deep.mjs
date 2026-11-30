// ITA-123: exercise /feed as player1 (tabs, scroll, like/unlike, comments toggle/add/delete, report, composer post/delete); log all >=400 + console errors.
import { createRequire } from "node:module";
const require = createRequire(new URL("../../../apps/web/package.json", import.meta.url).pathname);
const { chromium } = require("@playwright/test");
const BASE = process.env.BASE ?? "http://localhost:3200";
const b = await chromium.launch({ channel: "chrome", headless: true });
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
      if (r.status() < 400) return;
      const q = r.request();
      let body = "";
      try {
        body = (await r.text()).slice(0, 400);
      } catch {}
      log("HTTP", r.status(), q.method(), r.url(), "body=", body);
    });
    await p.goto(BASE + "/sign-in");
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(1000);
    await p.getByTestId("email").fill("player1@test.local");
    await p.getByTestId("password").fill("Password123!");
    await p.getByTestId("submit").click({ force: true });
    await p.waitForURL((u) => !u.pathname.startsWith("/sign-in"));
    await p.goto(BASE + "/feed");
    await p.waitForLoadState("networkidle").catch(() => {});
    for (const tab of await p.locator('[data-testid^="tab-"]').all()) {
      await tab.click();
      await p.waitForTimeout(1200);
      log(
        "tab",
        await tab.getAttribute("data-testid"),
        "posts:",
        await p.getByTestId("post-card").count(),
      );
    }
    for (let i = 0; i < 6; i++) {
      await p.mouse.wheel(0, 2500);
      await p.waitForTimeout(500);
    }
    const more = p.getByRole("button", { name: /more|thêm|xem thêm|load/i });
    if (await more.count()) {
      await more
        .first()
        .click()
        .catch(() => {});
      await p.waitForTimeout(800);
    }
    const card = p.getByTestId("post-card").first();
    await card.getByTestId("like-button").click();
    await p.waitForTimeout(600);
    await card.getByTestId("like-button").click();
    await p.waitForTimeout(600);
    await card.getByTestId("comments-toggle").click();
    await p.waitForTimeout(800);
    const ci = card.getByTestId("comment-input");
    if (await ci.count()) {
      await ci.fill("smoke " + Date.now());
      await ci.press("Enter");
      await p.waitForTimeout(800);
      const del = card.getByTestId("delete-comment");
      if (await del.count()) {
        await del.first().click();
        await p.waitForTimeout(500);
      }
    }
    const rb = p.locator('[data-testid*="report"]').first();
    if (await rb.count()) {
      await rb.click().catch(() => {});
      await p.waitForTimeout(500);
    }
    await p.getByTestId("composer-body").fill("smoke-sweep post");
    await p
      .getByRole("button", { name: /đăng|post|publish/i })
      .first()
      .click()
      .catch(() => {});
    await p.waitForTimeout(1500);
    const mine = p.getByTestId("post-card").filter({ hasText: "smoke-sweep post" });
    if (await mine.count()) {
      await mine.first().getByTestId("delete-post").click();
      await p
        .getByRole("button", { name: /xóa|delete|xoá/i })
        .last()
        .click()
        .catch(() => {});
      await p.waitForTimeout(1000);
    }
    log("done");
    await ctx.close();
  }
await b.close();
