// BASE=http://localhost:3200 node docs/req/05-design/liquid-glass/review/E-details/capture.mjs
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(
  new URL("../../../../../../apps/web/package.json", import.meta.url),
)("@playwright/test");
const out = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.BASE ?? "http://localhost:3200";
const b = await chromium.launch();
for (const locale of ["vi", "en"])
  for (const scheme of ["light", "dark"])
    for (const w of [1280, 375]) {
      const c = await b.newContext({
        locale,
        colorScheme: scheme,
        viewport: { width: w, height: 800 },
      });
      await c.addCookies([{ name: "bsn_locale", value: locale, url: BASE }]);
      const p = await c.newPage();
      for (const path of ["sign-in", "sign-up", "courts"]) {
        await p.goto(`${BASE}/${path}`);
        await p.waitForLoadState("networkidle");
        await p.screenshot({ path: `${out}/${path}-${locale}-${scheme}-${w}.png` });
        const sel = p.getByTestId("language-switcher").first();
        if (await sel.count()) {
          const bb = await sel.boundingBox();
          if (bb)
            await p.screenshot({
              path: `${out}/${path}-${locale}-${scheme}-${w}-langcrop.png`,
              clip: {
                x: Math.max(0, bb.x - 20),
                y: Math.max(0, bb.y - 10),
                width: bb.width + 40,
                height: bb.height + 20,
              },
            });
        }
      }
      await c.close();
    }
await b.close();
