import { expect, test, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

const PAGES = ["/feed", "/messages", "/courts", "/clubs"];

async function headerHeight(page: Page) {
  return Math.round((await page.getByRole("banner").boundingBox())!.height);
}

const scrollWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

for (const [name, width] of [
  ["desktop", 1280],
  ["mobile", 375],
  ["narrow", 320],
] as const) {
  test(`header is one fixed-height row and never scrolls sideways (${name})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
    const heights = new Set<number>();
    for (const path of PAGES) {
      await open(page, path);
      heights.add(await headerHeight(page));
      expect(await scrollWidth(page)).toBeLessThanOrEqual(width);
    }
    expect(heights.size).toBe(1);
    await expect(page.getByRole("banner")).not.toContainText(/[🔔💬]/u);
    if (width < 1024) {
      await page.getByTestId("menu-button").click();
      await expect(page.getByTestId("mobile-nav")).toBeVisible();
      expect(await headerHeight(page)).toBe([...heights][0]);
      expect(await scrollWidth(page)).toBeLessThanOrEqual(width);
    }
  });
}

test("active link is marked with aria-current and keeps its weight", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/courts");
  const active = page.getByTestId("main-nav").locator('a[aria-current="page"]');
  await expect(active).toHaveCount(1);
  const other = page.getByTestId("main-nav").locator("a:not([aria-current])").first();
  const weight = (l: typeof active) => l.evaluate((e) => getComputedStyle(e).fontWeight);
  expect(await weight(active)).toBe(await weight(other));
});

test("skip link is the first tab stop and moves focus to main", async ({ page }) => {
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/clubs");
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("skip-link")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main#main")).toBeFocused();
});

test("at 375 px tab order matches visual order: menu button is last, panel follows it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/feed");
  const stops: { id: string; x: number }[] = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    stops.push(
      await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const r = el.getBoundingClientRect();
        return { id: el.getAttribute("data-testid") ?? el.getAttribute("href") ?? "", x: r.left };
      }),
    );
  }
  expect(stops.map((s) => s.id)).toEqual([
    "skip-link",
    "/feed",
    "message-badge",
    "notification-badge",
    "user-menu",
    "menu-button",
  ]);
  const xs = stops.slice(1).map((s) => s.x);
  expect(xs).toEqual([...xs].sort((a, b) => a - b));
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("mobile-nav")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("mobile-nav").getByRole("link").first()).toBeFocused();
});

test("avatar menu works from the keyboard and contains Sign out", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  const trigger = page.getByTestId("user-menu");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("sign-out")).toBeVisible();
  await expect(page.getByTestId("menu-profile")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("sign-out")).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByTestId("sign-out")).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.getByTestId("sign-out")).toBeFocused();
});

// Design direction §10: never truncate the brand to fit the pill. Signed in below sm the mark alone
// (audit E W5: with message, bell, avatar and menu the short name pushed the menu button off screen
// at 375), from sm the mark + "Badminton"; the link's accessible name stays the full name.
for (const width of [375, 320, 640]) {
  test(`brand never truncated, menu button fully on screen (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
    await open(page, "/feed");
    const brand = page.getByRole("banner").getByRole("link", { name: "Badminton Social Network" });
    await expect(brand).toHaveText(width >= 640 ? "Badminton" : "", { useInnerText: true });
    await expect(brand.getByTestId("brand-logo")).toBeVisible();
    if (width >= 640) {
      const name = brand.getByTestId("brand-name");
      expect(await name.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    }
    expect((await brand.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const menu = (await page.getByTestId("menu-button").boundingBox())!;
    expect(menu.width).toBeGreaterThanOrEqual(44);
    // The pill's own 16 px inset (+ 8 px page gutter) stays clear of the button.
    expect(menu.x + menu.width).toBeLessThanOrEqual(width - 16);
  });
}

// LG-7 (ITA-201): on a real account with 47 unread notifications the bell count widened the bar and
// pushed the menu button to 395 px at 375. Counts sit on the icon corner, capped at "99+", so the
// links stay 44 px wide whatever the count. Counts are mocked so the test does not depend on DB state.
for (const width of [320, 375, 640]) {
  test(`two- and three-digit unread badges keep the menu button on screen (${width} px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
    await page.route("**/rest/v1/rpc/unread_message_total*", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: "47" }),
    );
    await page.route("**/rest/v1/notifications*", (route) =>
      route.request().method() === "HEAD"
        ? route.fulfill({
            status: 200,
            headers: {
              "access-control-allow-origin": "*",
              "access-control-expose-headers": "content-range",
              "content-range": "*/147",
            },
          })
        : route.continue(),
    );
    await open(page, "/feed");
    const messages = page.getByTestId("message-badge");
    const bell = page.getByTestId("notification-badge");
    await expect(messages.getByTestId("message-badge-count")).toHaveText("47");
    await expect(bell.getByTestId("notification-badge-count")).toHaveText("99+");
    await expect(bell).toHaveAttribute("aria-label", /\(147\)/);
    for (const link of [messages, bell])
      expect(Math.round((await link.boundingBox())!.width)).toBe(44);
    const menu = (await page.getByTestId("menu-button").boundingBox())!;
    expect(menu.x + menu.width).toBeLessThanOrEqual(width - 16);
    expect(await scrollWidth(page)).toBeLessThanOrEqual(width);
    if (width === 375)
      await page.screenshot({ path: "../../docs/qa/evidence/ITA-201/header-375-badges.png" });
  });
}

test("signed out at 375 px the brand shows the short name", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await open(page, "/sign-in");
  const brand = page.getByRole("banner").getByRole("link", { name: "Badminton Social Network" });
  await expect(brand).toHaveText("Badminton", { useInnerText: true });
});

test("desktop nav links and the Compete group are 44 px targets with an SVG chevron", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/feed");
  const nav = page.getByTestId("main-nav");
  for (const el of await nav.locator("a, button").all())
    expect((await el.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const group = nav.getByTestId("nav-group");
  await expect(group).not.toContainText("▾");
  const chevron = (await group.locator("svg").boundingBox())!;
  expect(Math.round(chevron.width)).toBe(16);
});

test("at 375 px tapping the link of the current page closes the menu panel", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/feed");
  await page.getByTestId("menu-button").click();
  const panel = page.getByTestId("mobile-nav");
  await expect(panel).toBeVisible();
  await panel.locator('a[aria-current="page"]').click();
  await expect(panel).toHaveCount(0);
  await expect(page.getByTestId("menu-button")).toHaveAttribute("aria-expanded", "false");
  await expect(page).toHaveURL(/\/feed$/);
});
