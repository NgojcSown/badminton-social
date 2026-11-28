// ITA-98: ITA-9 AC1 overflow audit. Usage: BASE=http://127.0.0.1:3200 node ita98-overflow.mjs
import { chromium } from "../../../../apps/web/node_modules/@playwright/test/index.mjs";
const BASE = process.env.BASE ?? "http://127.0.0.1:3200";
const routes = ["/feed", "/partners", "/clubs", "/courts", "/messages", "/profile"];
const b = await chromium.launch();
let bad = 0;
for (const width of [375, 1280])
  for (const loc of ["vi", "en"]) {
    const c = await b.newContext({
      locale: loc === "vi" ? "vi-VN" : "en-US",
      viewport: { width, height: 800 },
    });
    await c.addCookies([{ name: "bsn_locale", value: loc, url: BASE }]);
    const p = await c.newPage();
    await p.goto(`${BASE}/sign-in`);
    await p.locator("input[type=email]").fill("player1@test.local");
    await p.locator("input[type=password]").fill("Password123!");
    await p.locator("form button[type=submit]").click();
    await p.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 20000 });
    for (const r of routes) {
      await p.goto(BASE + r, { waitUntil: "networkidle" });
      const m = await p.evaluate(
        (w) => ({
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
          off: [...document.querySelectorAll("body *")]
            .filter((e) => e.getBoundingClientRect().right > w + 0.5)
            .slice(0, 5)
            .map(
              (e) =>
                `${e.tagName.toLowerCase()}[${e.getAttribute("data-testid") ?? e.className.toString().slice(0, 50)}] right=${Math.round(e.getBoundingClientRect().right)}`,
            ),
        }),
        width,
      );
      const ok = m.sw <= m.cw;
      if (!ok) bad++;
      console.log(
        `${ok ? "PASS" : "FAIL"} ${width}px ${loc} ${r} scrollWidth=${m.sw} clientWidth=${m.cw}${ok ? "" : " offenders: " + m.off.join("; ")}`,
      );
      if (r === "/profile" && width === 375)
        await p.screenshot({
          path: `docs/qa/evidence/r1-fixes/ita98-profile-375-${loc}.png`,
          fullPage: true,
        });
    }
    await c.close();
  }
await b.close();
console.log(bad ? `FAILURES: ${bad}` : "ALL PASS");
