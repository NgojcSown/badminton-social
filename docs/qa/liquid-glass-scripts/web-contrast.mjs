// ITA-143: contrast of the top bar and avatar menu text over a black and a white test backdrop (04-accessibility.md §1, rule 6).
// Usage: node web-contrast.mjs  -> docs/qa/evidence/liquid-glass/qc/contrast/{*.png,boxes.json}; then python3 web-contrast.py
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const require = createRequire(path.join(ROOT, "apps/web/package.json"));
const { chromium } = require("@playwright/test");
const BASE = process.env.BASE ?? "http://127.0.0.1:3200";
const OUT = path.join(ROOT, "docs/qa/evidence/liquid-glass/qc/contrast");
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: "chrome", headless: true });
// sign in once
const c0 = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p0 = await c0.newPage();
await p0.goto(BASE + "/sign-in");
await p0.waitForLoadState("networkidle");
await p0.getByTestId("email").fill("player1@test.local");
await p0.getByTestId("password").fill("Password123!");
await p0.waitForTimeout(1200);
await p0.getByTestId("submit").click({ force: true });
await p0.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 20000 });
const state = await c0.storageState();
await c0.close();
const out = [];
for (const w of [1280, 375])
  for (const scheme of ["light", "dark"])
    for (const rt of [false, true])
      for (const bd of ["black", "white"])
        for (const menu of ["none", "avatar", "nav"]) {
          if (menu === "nav" && w >= 1024) continue;
          const ctx = await b.newContext({
            viewport: { width: w, height: 800 },
            colorScheme: scheme,
            storageState: state,
            locale: "en-US",
          });
          await ctx.addCookies([{ name: "bsn_locale", value: "en", url: BASE }]);
          if (rt)
            await ctx.addInitScript(() => localStorage.setItem("bsn_reduce_transparency", "1"));
          const page = await ctx.newPage();
          await page.goto(BASE + "/feed", { waitUntil: "networkidle" });
          await page.waitForTimeout(800);
          if (menu !== "none") {
            const t =
              menu === "nav"
                ? page.getByTestId("menu-button")
                : page.locator("header [aria-haspopup]").first();
            await t
              .click({ force: true })
              .catch((e) => console.log("click fail", menu, e.message.slice(0, 80)));
            await page.waitForTimeout(600);
          }
          // test backdrop sits between the page content (below) and the header (z-30)
          await page.evaluate((c) => {
            const d = document.createElement("div");
            d.id = "qc-backdrop";
            d.style.cssText = `position:fixed;inset:0;z-index:20;background:${c};pointer-events:none`;
            document.body.appendChild(d);
          }, bd);
          const key = `${w}-${scheme}${rt ? "-rt" : ""}-${bd}${menu !== "none" ? "-" + menu : ""}`;
          // collect text boxes + colours inside the header and open menus, then hide the text for a clean background shot
          const boxes = await page.evaluate(() => {
            const roots = [...document.querySelectorAll("header, [role=menu], [role=dialog], nav")];
            const seen = new Set(),
              res = [];
            for (const r of roots)
              for (const e of r.querySelectorAll("*")) {
                const own = [...e.childNodes]
                  .filter((n) => n.nodeType === 3 && n.textContent.trim())
                  .map((n) => n.textContent.trim())
                  .join(" ");
                if (!own || seen.has(e)) continue;
                seen.add(e);
                const bb = e.getBoundingClientRect();
                const s = getComputedStyle(e);
                if (
                  bb.width < 2 ||
                  bb.height < 2 ||
                  s.visibility === "hidden" ||
                  bb.bottom < 0 ||
                  bb.top > innerHeight
                )
                  continue;
                res.push({
                  text: own.slice(0, 40),
                  x: bb.x,
                  y: bb.y,
                  w: bb.width,
                  h: bb.height,
                  color: s.color,
                  size: parseFloat(s.fontSize),
                  weight: s.fontWeight,
                  op: s.opacity,
                });
              }
            return res;
          });
          await page.screenshot({ path: path.join(OUT, key + "-full.png") });
          await page.addStyleTag({
            content:
              "header *, [role=menu] *, [role=dialog] *, nav * { color: transparent !important; text-shadow:none !important } header svg, [role=menu] svg { opacity:0 !important }",
          });
          await page.screenshot({ path: path.join(OUT, key + "-bg.png") });
          out.push({ key, w, boxes });
          await ctx.close();
        }
fs.writeFileSync(path.join(OUT, "boxes.json"), JSON.stringify(out, null, 1));
await b.close();
console.log("ok", out.length);
