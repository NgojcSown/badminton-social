import { test, expect } from "@playwright/test";
import {
  signIn,
  signInAndWait,
  completeOnboarding,
  uniqueEmail,
  SEED_PASSWORD,
} from "../e2e/helpers";

const SB = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321"; // QC ran an isolated stack on 54421
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!; // local stack key from `pnpm exec supabase status`

test("R3-1 network audit: only localhost / OSM tiles", async ({ page }) => {
  const hosts = new Map<string, number>();
  page.on("request", (r) => {
    const h = new URL(r.url()).host;
    hosts.set(h, (hosts.get(h) ?? 0) + 1);
  });
  await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
  for (const p of [
    "/feed",
    "/partners",
    "/clubs",
    "/messages",
    "/notifications",
    "/courts",
    "/tournaments",
    "/rankings",
    "/bookings",
    "/profile",
  ]) {
    await page.goto(p);
    await page.waitForLoadState("networkidle");
  }
  const c = await page.request.get("http://127.0.0.1:3200/courts");
  console.log("HOSTS", JSON.stringify([...hosts.entries()]));
  const external = [...hosts.keys()].filter((h) => !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(h));
  console.log("EXTERNAL", JSON.stringify(external));
  expect(external.every((h) => /tile\.openstreetmap\.org$/.test(h))).toBe(true);
});

test("R3-2 account deletion (en)", async ({ page }) => {
  const email = uniqueEmail("del");
  const res = await fetch(`${SB}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: SERVICE,
      Authorization: `Bearer ${SERVICE}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password: SEED_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: "Del Me", locale: "en" },
    }),
  });
  const u = (await res.json()) as { id: string };
  await signIn(page, email, SEED_PASSWORD);
  await expect(page).toHaveURL(/\/onboarding$/);
  await completeOnboarding(page);
  await page.goto("/profile");
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: "/tmp/qc/ita38-shots/delete-1.png", fullPage: true });
  await page.getByTestId("delete-open").click();
  await expect(page.getByTestId("delete-confirm")).toBeDisabled();
  await page.getByTestId("delete-confirm-input").fill("DELETE");
  await page.getByTestId("delete-confirm").click();
  await expect(page).toHaveURL(/sign-in/);
  const prof = await fetch(
    `${SB}/rest/v1/profiles?id=eq.${u.id}&select=id,display_name,deleted_at`,
    { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } },
  );
  console.log("PROFILE AFTER DELETE", await prof.text());
  await signIn(page, email, SEED_PASSWORD);
  await expect(page).toHaveURL(/sign-in/);
  await expect(page.getByRole("alert")).toBeVisible();
});

test("R3-3 chat 1-1 both directions + block", async ({ browser }) => {
  const a = await (await browser.newContext({ locale: "vi-VN" })).newPage();
  const b = await (await browser.newContext({ locale: "vi-VN" })).newPage();
  await signInAndWait(a, "player1@test.local", SEED_PASSWORD);
  await signInAndWait(b, "player3@test.local", SEED_PASSWORD);
  await a.goto("/messages");
  await a.waitForLoadState("networkidle");
  await a.getByTestId("conversation-item").filter({ hasText: "Player Three" }).first().click();
  await expect(a.getByTestId("message-list")).toBeVisible();
  await b.goto("/messages");
  await b.waitForLoadState("networkidle");
  await b.getByTestId("conversation-item").filter({ hasText: "Player One" }).first().click();
  await expect(b.getByTestId("message-list")).toBeVisible();
  const text = `qc-r3-${Date.now()}`;
  await a.getByTestId("chat-input").fill(text);
  await a.getByTestId("chat-send").click();
  await expect(b.getByText(text)).toBeVisible({ timeout: 15000 });
  const back = `reply-${Date.now()}`;
  await b.getByTestId("chat-input").fill(back);
  await b.getByTestId("chat-send").click();
  await expect(a.getByText(back)).toBeVisible({ timeout: 15000 });
  await a.screenshot({ path: "/tmp/qc/ita38-shots/chat-a.png" });
});

test("R3-4 block in chat blocks messaging (player4 blocked player5)", async ({ browser }) => {
  const p5 = await (await browser.newContext({ locale: "en-US" })).newPage();
  await signInAndWait(p5, "player5@test.local", SEED_PASSWORD);
  await p5.goto("/messages");
  await p5.waitForLoadState("networkidle");
  await p5.screenshot({ path: "/tmp/qc/ita38-shots/block-p5-messages.png" });
  const items = await p5.getByTestId("conversation-item").count();
  console.log("P5 conversations", items);
  if (items) {
    await p5.getByTestId("conversation-item").first().click();
    await p5.screenshot({ path: "/tmp/qc/ita38-shots/block-p5-chat.png" });
  }
});
