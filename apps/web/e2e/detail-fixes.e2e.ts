import { expect, test, type Locator, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

/** ITA-202 (design audit E, W5-W20): signed-in detail fixes, zoomed crops for the hand-off. */
const EVIDENCE = "../../docs/qa/evidence/ITA-202";

test.use({ deviceScaleFactor: 2 });

async function shot(page: Page, target: Locator, file: string) {
  const b = (await target.boundingBox())!;
  const pad = 8;
  const vw = page.viewportSize()!.width;
  await page.screenshot({
    path: `${EVIDENCE}/${file}`,
    fullPage: true,
    clip: {
      x: Math.max(0, b.x - pad),
      y: Math.max(0, b.y + (await page.evaluate(() => scrollY)) - pad),
      width: Math.min(vw, b.width + 2 * pad),
      height: b.height + 2 * pad,
    },
  });
}

/** Unchecked token box: no native appearance, fill is --color-background (never OS white in dark). */
async function expectTokenCheckbox(box: Locator) {
  const s = await box.evaluate((el) => {
    const cs = getComputedStyle(el);
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--color-background");
    return {
      appearance: cs.appearance,
      bg: cs.backgroundColor,
      token: `rgb(${bg.trim().split(/\s+/).join(", ")})`,
      checked: (el as HTMLInputElement).checked,
    };
  });
  expect(s.appearance).toBe("none");
  if (!s.checked) expect(s.bg).toBe(s.token);
}

for (const width of [1280, 375]) {
  for (const scheme of ["light", "dark"] as const) {
    for (const locale of ["vi", "en"] as const) {
      const tag = `${locale}-${scheme}-${width}`;
      test(`signed-in detail fixes (${tag})`, async ({ page }) => {
        test.setTimeout(120_000);
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height: 900 });
        await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
        await page
          .context()
          .addCookies([{ name: "bsn_locale", value: locale, url: new URL(page.url()).origin }]);

        // W5 / W17: header.
        await open(page, "/feed");
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        if (width < 1024) {
          const menu = (await page.getByTestId("menu-button").boundingBox())!;
          expect(menu.x + menu.width).toBeLessThanOrEqual(width - 16);
        } else {
          for (const el of await page.getByTestId("main-nav").locator("a, button").all())
            expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        }
        await page.getByRole("banner").screenshot({ path: `${EVIDENCE}/header-${tag}.png` });

        // W6 / W9 / W10 / W11: courts.
        await open(page, "/courts");
        await expectTokenCheckbox(page.getByTestId("filter-open-now"));
        const widths = await page
          .locator('[role="search"] select')
          .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
        expect(new Set(widths).size).toBe(1);
        await page.getByTestId("filter-open-now").focus();
        await shot(page, page.locator('[role="search"]'), `courts-filters-focus-${tag}.png`);
        await page.getByTestId("filter-open-now").check();
        await expect(page.getByTestId("filter-open-now")).toBeChecked();
        await shot(page, page.locator('[role="search"]'), `courts-filters-checked-${tag}.png`);
        await page.getByTestId("filter-open-now").uncheck();
        await shot(
          page,
          page.getByTestId("suggest-court-link").locator(".."),
          `courts-title-${tag}.png`,
        );
        const cards = page.getByTestId("court-item");
        const gaps = await cards.evaluateAll((els) =>
          els.slice(0, 4).map((li) => {
            const h = li.querySelector("h2")!.getBoundingClientRect();
            const p = li.querySelector("p")!.getBoundingClientRect();
            return Math.round(p.top - h.bottom);
          }),
        );
        expect(new Set(gaps).size).toBe(1);
        await shot(page, cards.first(), `courts-card-${tag}.png`);

        // W6 / W8 / W18: profile.
        await open(page, "/profile");
        await expectTokenCheckbox(page.getByTestId("profile-show-district"));
        const level = await page
          .getByTestId("profile-level")
          .evaluate((el) => (el as HTMLSelectElement).selectedOptions[0]!.text);
        expect(level).not.toContain(":");
        await expect(page.getByTestId("profile-level-hint")).not.toBeEmpty();
        await shot(
          page,
          page.getByTestId("profile-level").locator("xpath=../.."),
          `profile-level-${tag}.png`,
        );
        await shot(
          page,
          page.getByTestId("profile-show-district").locator("xpath=../.."),
          `profile-checkbox-${tag}.png`,
        );
        await shot(page, page.getByTestId("avatar-uploader"), `profile-avatar-${tag}.png`);

        // W12: clubs actions.
        await open(page, "/clubs");
        const session = (await page.getByTestId("open-create-session").boundingBox())!;
        const club = (await page.getByTestId("open-create-club").boundingBox())!;
        // Below sm one full-width row of two equal buttons.
        if (width < 640) expect(Math.round(session.width)).toBe(Math.round(club.width));
        expect(Math.round(session.y)).toBe(Math.round(club.y));
        await shot(
          page,
          page.getByTestId("open-create-club").locator("xpath=../.."),
          `clubs-actions-${tag}.png`,
        );

        // W13: tournaments filters, one label pattern and one width.
        await open(page, "/tournaments");
        const filters = page.getByTestId("tournament-filters");
        // ITA-440 (C m7): label above the select, like the courts and partners filters.
        const selects = filters.locator("select");
        await expect(selects).toHaveCount(3);
        const selectWidths = await selects.evaluateAll((els) =>
          els.map((e) => Math.round(e.getBoundingClientRect().width)),
        );
        expect(new Set(selectWidths).size).toBe(1);
        for (const el of await selects.all())
          await expect(el.locator("xpath=..")).toContainText(/\S/);
        await shot(page, filters, `tournaments-filters-${tag}.png`);

        // W15: messages, time on the name line, preview always present.
        await open(page, "/messages");
        const items = page.getByTestId("conversation-item");
        if ((await items.count()) > 0) {
          for (const p of await page.getByTestId("conversation-preview").all())
            await expect(p).not.toBeEmpty();
          await shot(page, page.getByTestId("conversation-list"), `messages-${tag}.png`);
        }

        // W16: bookings QR card.
        await open(page, "/bookings");
        const qr = page.getByTestId("vietqr-card").first();
        if (await qr.isVisible()) await shot(page, qr, `bookings-qr-${tag}.png`);

        // W19: rankings table. "Wins" keeps clear of the screen edge: 8 px cell padding from sm up;
        // below sm the outer cells have none so the table fits 320 px (LG-9, ITA-221) and the last
        // column ends on the page's 16 px content edge instead.
        await open(page, "/rankings");
        const board = page.getByTestId("leaderboard");
        if (await board.isVisible()) {
          const last = await board
            .locator("th")
            .last()
            .evaluate((el) => ({
              pad: getComputedStyle(el).paddingRight,
              right: el.getBoundingClientRect().right,
            }));
          expect(last.pad).toBe(width < 640 ? "0px" : "8px");
          expect(last.right).toBeLessThanOrEqual(width - 16);
          await shot(page, board, `rankings-${tag}.png`);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width,
        );
      });
    }
  }
}

for (const locale of ["vi", "en"] as const) {
  test(`admin courts at 375: text links line up with the text above (W14, ${locale})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 900 });
    await signInAndWait(page, "admin@test.local", SEED_PASSWORD);
    await page
      .context()
      .addCookies([{ name: "bsn_locale", value: locale, url: new URL(page.url()).origin }]);
    await open(page, "/admin/courts");
    const box = async (l: Locator) => (await l.boundingBox())!;
    const textLeft = (l: Locator) =>
      l.evaluate(
        (el) => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft),
      );
    const h1 = page.getByRole("heading", { level: 1 });
    const link = page.getByTestId("submissions-link");
    // Only a link that wrapped under the heading must share its text edge.
    if ((await box(link)).y >= (await box(h1)).y + (await box(h1)).height - 1)
      expect(Math.abs((await textLeft(link)) - (await box(h1)).x)).toBeLessThanOrEqual(1);
    const row = page.getByTestId("admin-court-item").first();
    const name = row.locator("p").first();
    const edit = row.getByRole("link");
    if ((await box(edit)).y > (await box(row.locator("p").last())).y)
      expect(Math.abs((await textLeft(edit)) - (await box(name)).x)).toBeLessThanOrEqual(1);
    await shot(page, link.locator(".."), `admin-courts-title-${locale}-375.png`);
    await shot(page, row, `admin-courts-row-${locale}-375.png`);
  });
}
