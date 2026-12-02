import { expect, type Locator, type Page } from "@playwright/test";

export const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
export const SEED_PASSWORD = "Password123!";

interface MailpitMessage {
  ID: string;
  Subject: string;
}

/** Waits for a mail to `to` whose subject contains `subject`, and returns the first link of its HTML body. */
export async function linkFromMail(to: string, subject: string): Promise<string> {
  let link = "";
  await expect
    .poll(
      async () => {
        const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
        const body = (await res.json()) as { messages: MailpitMessage[] };
        const msg = body.messages.find((m) => m.Subject.includes(subject));
        if (!msg) return false;
        const full = (await (await fetch(`${MAILPIT}/api/v1/message/${msg.ID}`)).json()) as {
          HTML: string;
        };
        const match = /href="([^"]+)"/.exec(full.HTML);
        link = match ? match[1]!.replaceAll("&amp;", "&") : "";
        return link !== "";
      },
      { timeout: 20_000, message: `mail "${subject}" to ${to}` },
    )
    .toBe(true);
  return link;
}

/** Navigates and waits for hydration, so form submits are handled by React, not natively. */
export async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

export function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e4)}@test.local`;
}

export async function signIn(page: Page, email: string, password: string) {
  await open(page, "/sign-in");
  await page.getByTestId("email").fill(email);
  await page.getByTestId("password").fill(password);
  await page.getByTestId("submit").click({ force: true });
}

/** Fills the onboarding form (level + district) and submits it; lands on /feed. */
export async function completeOnboarding(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.getByTestId("profile-level").selectOption("4");
  await page.getByTestId("profile-district").selectOption("005");
  await page.getByTestId("profile-save").click({ force: true });
  await expect(page).toHaveURL(/\/feed$/);
}

/**
 * Signs up through the UI and confirms through the Mailpit link. Lands on /onboarding, which is
 * completed unless `onboard: false`, so by default the page ends up signed in on /feed.
 */
export async function registerAndConfirm(
  page: Page,
  opts: { email: string; password: string; name: string; locale: "vi" | "en"; onboard?: boolean },
) {
  await open(page, "/sign-up");
  // The account language follows the header switcher (UX-036: no language field in the form).
  const switcher = page.getByTestId("language-switcher");
  if ((await switcher.inputValue()) !== opts.locale) {
    await switcher.selectOption(opts.locale);
    await expect(page.locator("html")).toHaveAttribute("lang", opts.locale);
    await page.waitForLoadState("networkidle");
  }
  await page.getByTestId("display-name").fill(opts.name);
  await page.getByTestId("email").fill(opts.email);
  await page.getByTestId("password").fill(opts.password);
  await page.getByTestId("submit").click({ force: true });
  await expect(page.getByTestId("check-email")).toBeVisible();
  const link = await linkFromMail(opts.email, "Xác nhận");
  await page.goto(link);
  await expect(page).toHaveURL(/\/onboarding$/);
  if (opts.onboard !== false) await completeOnboarding(page);
}

/** Reads the profile row of a user through the public API with that user's own token. */
export async function readProfile(email: string, password: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const tokenRes = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const { access_token, user } = (await tokenRes.json()) as {
    access_token: string;
    user: { id: string };
  };
  const res = await fetch(
    `${url}/rest/v1/profiles?id=eq.${user.id}&select=locale,display_name,role`,
    {
      headers: { apikey: key, Authorization: `Bearer ${access_token}` },
    },
  );
  const rows = (await res.json()) as { locale: string; display_name: string; role: string }[];
  return rows[0]!;
}

/** Signs in with valid credentials and waits for the redirect, so later navigations do not race it. */
export async function signInAndWait(page: Page, email: string, password: string) {
  await signIn(page, email, password);
  await expect(page).toHaveURL(/\/feed$/);
}

/** Opens the avatar menu in the header (sign out, language, profile live inside it). */
export async function openUserMenu(page: Page) {
  const trigger = page.getByTestId("user-menu");
  if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click();
  await page.getByTestId("user-name").waitFor();
}

/** Picks an item ("edit-post", "delete-post", "report-post") from a post card's "⋯" menu. */
export async function postAction(card: Locator, item: string) {
  await card.getByTestId("post-menu").click({ force: true });
  await card.getByTestId(item).click({ force: true });
}
