import { expect, test, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, registerAndConfirm, signInAndWait, uniqueEmail } from "./helpers";

const PLAYER1 = "11111111-1111-4111-8111-111111111111";
const PLAYER2 = "22222222-2222-4222-8222-222222222222";

/** A real PNG of the given size, drawn in the browser (no image library needed). */
async function pngBuffer(page: Page, w: number, h: number): Promise<Buffer> {
  const b64 = await page.evaluate(
    ([width, height]) => {
      const c = document.createElement("canvas");
      c.width = width!;
      c.height = height!;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#2563eb";
      ctx.fillRect(0, 0, width!, height!);
      return c.toDataURL("image/png").split(",")[1]!;
    },
    [w, h],
  );
  return Buffer.from(b64, "base64");
}

test("new user is sent to onboarding, must give level + district, and the data persists", async ({
  page,
}) => {
  await registerAndConfirm(page, {
    email: uniqueEmail("onboard"),
    password: "password123",
    name: "Onboard User",
    locale: "en",
    onboard: false,
  });
  // Other pages bounce back to onboarding until it is done.
  await open(page, "/courts");
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.getByTestId("profile-save").click({ force: true });
  await expect(page.getByText("Please fill in this field.")).toHaveCount(2);

  await page.getByTestId("profile-level").selectOption("3");
  await page.getByTestId("profile-district").selectOption("005");
  // UX-035: optional fields are folded on onboarding; the player opens them to fill them.
  await expect(page.getByTestId("profile-style")).toBeHidden();
  await page.getByTestId("profile-optional").locator("summary").click();
  await page.getByTestId("profile-style").selectOption("doubles");
  await page.getByTestId("profile-bio").fill("Plays on weekends");
  await page.getByTestId("profile-save").click({ force: true });
  await expect(page).toHaveURL(/\/feed$/);

  await open(page, "/profile");
  await expect(page.getByTestId("profile-level")).toHaveValue("3");
  await expect(page.getByTestId("profile-district")).toHaveValue("005");
  await expect(page.getByTestId("profile-style")).toHaveValue("doubles");
  await expect(page.getByTestId("profile-bio")).toHaveValue("Plays on weekends");
  // Onboarding is finished: the screen is no longer reachable.
  await open(page, "/onboarding");
  await expect(page).toHaveURL(/\/feed$/);
});

test("avatar: wrong type and >5 MB are rejected, a large image is resized to <= 512px", async ({
  page,
}) => {
  await registerAndConfirm(page, {
    email: uniqueEmail("avatar"),
    password: "password123",
    name: "Avatar User",
    locale: "en",
  });
  await open(page, "/profile");
  const input = page.getByTestId("avatar-input");

  await input.setInputFiles({
    name: "a.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("x"),
  });
  await expect(page.getByTestId("avatar-error")).toHaveText(/JPG, PNG or WebP/);

  await input.setInputFiles({
    name: "big.png",
    mimeType: "image/png",
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  });
  await expect(page.getByTestId("avatar-error")).toHaveText(/too large/);

  await input.setInputFiles({
    name: "ok.png",
    mimeType: "image/png",
    buffer: await pngBuffer(page, 1600, 1000),
  });
  const img = page.getByTestId("avatar-image");
  await expect(img).toBeVisible();
  await expect(page.getByTestId("avatar-error")).toHaveCount(0);
  const size = await img.evaluate(async (el) => {
    const i = el as HTMLImageElement;
    await i.decode();
    return { w: i.naturalWidth, h: i.naturalHeight };
  });
  expect(Math.max(size.w, size.h)).toBeLessThanOrEqual(512);
  expect(size.w).toBe(512);
});

test("hidden district and members-only visibility are enforced; follow/unfollow works", async ({
  page,
}) => {
  const email = uniqueEmail("viewer");
  await registerAndConfirm(page, { email, password: "password123", name: "Viewer", locale: "en" });

  // Player Two hides the district; Player One shows it.
  await open(page, `/players/${PLAYER2}`);
  await expect(page.getByTestId("profile-area")).toContainText("District hidden");
  await expect(page.getByTestId("profile-area")).not.toContainText("District 1");
  await open(page, `/players/${PLAYER1}`);
  await expect(page.getByTestId("profile-area")).toContainText("Cau Giay");

  // Follow, count goes up, unfollow, count goes down.
  await page.getByTestId("follow-toggle").click({ force: true });
  await expect(page.getByTestId("follow-toggle")).toHaveText("Unfollow");
  await open(page, `/players/${PLAYER1}`);
  await expect(page.getByTestId("follow-toggle")).toHaveText("Unfollow");
  await expect(page.getByTestId("profile-counts")).toContainText("1 followers");
  await page.getByTestId("follow-toggle").click({ force: true });
  await expect(page.getByTestId("follow-toggle")).toHaveText("Follow");

  // Anonymous requests cannot read members-only profiles or the profiles table.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const anon = await fetch(`${url}/rest/v1/player_profiles?id=eq.${PLAYER2}&select=id`, {
    headers: { apikey: key },
  });
  expect(await anon.json()).toEqual([]);
  const table = await fetch(`${url}/rest/v1/profiles?select=skill_level`, {
    headers: { apikey: key },
  });
  expect(table.ok).toBe(false);
});

test("blocked users cannot view each other's profiles", async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  const emailA = uniqueEmail("blocker");
  const emailB = uniqueEmail("blocked");
  await registerAndConfirm(a, {
    email: emailA,
    password: "password123",
    name: "Blocker",
    locale: "en",
  });
  await registerAndConfirm(b, {
    email: emailB,
    password: "password123",
    name: "Blocked",
    locale: "en",
  });
  // Find B's id from its own profile link.
  await open(b, "/profile");
  const href = await b.getByRole("link", { name: "Player profile" }).getAttribute("href");
  const idB = href!.split("/").pop()!;
  await open(b, "/profile");
  const hrefA = await a
    .goto("/profile")
    .then(() => a.getByRole("link", { name: "Player profile" }).getAttribute("href"));
  const idA = hrefA!.split("/").pop()!;

  await open(a, `/players/${idB}`);
  await expect(a.getByTestId("profile-card")).toBeVisible();
  await a.getByTestId("profile-more").click({ force: true });
  await a.getByTestId("block-user").click({ force: true });
  await expect(a.getByRole("alertdialog").or(a.getByRole("dialog"))).toBeVisible();
  await expect(a).toHaveURL(new RegExp(`/players/${idB}$`));
  await a.getByTestId("confirm-action").click();
  await expect(a).toHaveURL(/\/feed$/);

  await open(a, `/players/${idB}`);
  await expect(a.getByText("Profile not found.")).toBeVisible();
  await open(b, `/players/${idA}`);
  await expect(b.getByText("Profile not found.")).toBeVisible();
});

test("seeded users can open their own profile (vi labels)", async ({ page }) => {
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/profile");
  await expect(page.getByTestId("profile-level")).toHaveValue("4");
});

for (const width of [375, 320]) {
  for (const loc of ["vi", "en"] as const) {
    test(`/profile fits a ${width} px viewport without horizontal scroll (${loc})`, async ({
      page,
      baseURL,
    }) => {
      await page.context().addCookies([{ name: "bsn_locale", value: loc, url: baseURL! }]);
      await page.setViewportSize({ width, height: 800 });
      await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
      await open(page, "/profile");
      await expect(page.getByTestId("avatar-input")).toBeAttached();
      const visibility = page.getByTestId("profile-visibility");
      await expect(visibility).toBeVisible();
      // Real (translated) option labels must be rendered, not empty/placeholder options.
      const labels = await visibility.locator("option").allTextContents();
      expect(labels.length).toBeGreaterThan(1);
      for (const l of labels) expect(l.trim().length).toBeGreaterThan(3);
      const { scrollWidth, clientWidth, offenders } = await page.evaluate((w) => {
        const off = [...document.querySelectorAll("body *")]
          .filter((e) => e.getBoundingClientRect().right > w + 0.5)
          .slice(0, 10)
          .map(
            (e) =>
              `${e.tagName.toLowerCase()}[${e.getAttribute("data-testid") ?? e.className.toString().slice(0, 50)}] right=${Math.round(e.getBoundingClientRect().right)}`,
          );
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          offenders: off,
        };
      }, width);
      expect(scrollWidth, `offenders: ${offenders.join("; ")}`).toBeLessThanOrEqual(clientWidth);
    });
  }
}

test("avatar file control is a keyboard-reachable styled button", async ({ page }) => {
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  await open(page, "/profile");
  await page.getByTestId("avatar-input").focus();
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Space");
  await chooser;
});

test("other-player profile: Follow and Message sit under the name at 375 px; Report/Block via keyboard menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await signInAndWait(page, "player2@test.local", SEED_PASSWORD);
  await open(page, `/players/${PLAYER1}`);
  for (const id of ["follow-toggle", "message-user", "profile-more"]) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box, id).not.toBeNull();
    expect(box!.y + box!.height, `${id} within first viewport`).toBeLessThanOrEqual(667);
  }
  await expect(page.getByTestId("report-user")).toHaveCount(0);
  await page.getByTestId("profile-more").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("report-user")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByTestId("block-user")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("profile-more")).toBeFocused();
});
