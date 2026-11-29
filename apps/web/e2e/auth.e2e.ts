import { expect, test } from "@playwright/test";
import {
  SEED_PASSWORD,
  linkFromMail,
  open,
  openUserMenu,
  readProfile,
  registerAndConfirm,
  signIn,
  uniqueEmail,
} from "./helpers";

test("sign-up with email confirmation lands on the feed with the chosen locale", async ({
  page,
}) => {
  const email = uniqueEmail("signup");
  await registerAndConfirm(page, {
    email,
    password: "password123",
    name: "E2E User",
    locale: "en",
  });
  // The language of the account is applied right after confirming.
  await openUserMenu(page);
  await expect(page.getByTestId("sign-out")).toHaveText("Sign out");
  await expect(page.getByTestId("user-name")).toHaveText("E2E User");
  const profile = await readProfile(email, "password123");
  expect(profile).toMatchObject({ locale: "en", display_name: "E2E User", role: "user" });
});

test("sign-up validates input in the UI language", async ({ page }) => {
  await open(page, "/sign-up");
  await page.getByTestId("display-name").fill("A");
  await page.getByTestId("email").fill("not-an-email");
  await page.getByTestId("password").fill("short");
  await page.getByTestId("submit").click({ force: true });
  await expect(page.getByText("Mật khẩu cần ít nhất 8 ký tự.")).toBeVisible();
  await expect(page.getByText("Email không hợp lệ.")).toBeVisible();
});

test("wrong password shows a translated error (vi and en)", async ({ page }) => {
  await signIn(page, "player1@test.local", "wrong-password");
  await expect(page.getByTestId("form-error")).toHaveText("Email hoặc mật khẩu không đúng.");
  await page.getByTestId("language-switcher").selectOption("en");
  await signIn(page, "player1@test.local", "wrong-password");
  await expect(page.getByTestId("form-error")).toHaveText("Incorrect email or password.");
});

test("protected route redirects to sign-in and returns after sign-in; sign-out works", async ({
  page,
}) => {
  await open(page, "/courts");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcourts$/);
  await page.getByTestId("email").fill("player1@test.local");
  await page.getByTestId("password").fill(SEED_PASSWORD);
  await page.getByTestId("submit").click({ force: true });
  await expect(page).toHaveURL(/\/courts$/);
  await openUserMenu(page);
  await expect(page.getByTestId("user-name")).toHaveText("Player One");

  await page.getByTestId("sign-out").click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await open(page, "/feed");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Ffeed$/);
});

test("each seeded test account can sign in", async ({ browser }) => {
  for (const email of ["player1@test.local", "player2@test.local", "admin@test.local"]) {
    const context = await browser.newContext({ locale: "vi-VN" });
    const page = await context.newPage();
    await signIn(page, email, SEED_PASSWORD);
    await expect(page).toHaveURL(/\/feed$/);
    await openUserMenu(page);
    await expect(page.getByTestId("sign-out")).toBeVisible();
    await context.close();
  }
});

test("signing in applies profiles.locale, switching language updates it", async ({ page }) => {
  // player2 is seeded with locale "en" while the browser asks for Vietnamese.
  await signIn(page, "player2@test.local", SEED_PASSWORD);
  await openUserMenu(page);
  await expect(page.getByTestId("sign-out")).toHaveText("Sign out");

  await page.getByTestId("language-vi").click();
  await openUserMenu(page);
  await expect(page.getByTestId("sign-out")).toHaveText("Đăng xuất");
  await expect
    .poll(async () => (await readProfile("player2@test.local", SEED_PASSWORD)).locale)
    .toBe("vi");

  // Restore the seeded value so reruns start from the same state.
  await page.getByTestId("language-en").click();
  await expect
    .poll(async () => (await readProfile("player2@test.local", SEED_PASSWORD)).locale)
    .toBe("en");
});

test("forgot password sends a reset link and the new password works", async ({ page }) => {
  const email = uniqueEmail("reset");
  await registerAndConfirm(page, {
    email,
    password: "password123",
    name: "Reset User",
    locale: "vi",
  });
  await openUserMenu(page);
  await page.getByTestId("sign-out").click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await open(page, "/forgot-password");
  await page.getByTestId("email").fill(email);
  await page.getByTestId("submit").click({ force: true });
  await expect(page.getByTestId("forgot-sent")).toBeVisible();
  const link = await linkFromMail(email, "Đặt lại mật khẩu");

  await open(page, link);
  await expect(page).toHaveURL(/\/reset-password$/);
  await page.getByTestId("password").fill("new-password-456");
  await page.getByTestId("confirm-password").fill("new-password-456");
  await page.getByTestId("submit").click({ force: true });
  await expect(page).toHaveURL(/\/feed$/);

  await openUserMenu(page);
  await page.getByTestId("sign-out").click();
  await signIn(page, email, "password123");
  await expect(page.getByTestId("form-error")).toBeVisible();
  await signIn(page, email, "new-password-456");
  await expect(page).toHaveURL(/\/feed$/);
});

test("forgot password does not reveal whether the email exists", async ({ page }) => {
  await open(page, "/forgot-password");
  await page.getByTestId("email").fill(uniqueEmail("nobody"));
  await page.getByTestId("submit").click({ force: true });
  await expect(page.getByTestId("forgot-sent")).toHaveText(
    "Nếu email này đã đăng ký, bạn sẽ nhận được liên kết đặt lại mật khẩu trong ít phút nữa.",
  );
});

test("auth forms keep Submit disabled until hydrated, so an early click cannot native-submit", async ({
  browser,
}) => {
  // Without JavaScript the page never hydrates: this is the state a too-early click hits.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const path of ["/sign-in", "/sign-up", "/forgot-password"]) {
    await page.goto(path);
    await expect(page.getByTestId("submit")).toBeDisabled();
  }
  await context.close();
});

test("the favicon is served (no 404 on a fresh profile)", async ({ page }) => {
  const res = await page.request.get("/favicon.ico");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toMatch(/icon/);
  await page.goto("/sign-in");
  await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute("href", /icon|favicon/);
});
