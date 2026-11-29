import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, completeOnboarding, open, signIn, uniqueEmail } from "./helpers";

test.describe.configure({ timeout: 150_000 });

const URL = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
// Well-known public service-role key of the local Supabase demo stack.
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";
const headers = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  "Content-Type": "application/json",
};
const EVIDENCE = "../../docs/qa/evidence/ITA-82";

async function rest(path: string, init?: RequestInit) {
  const res = await fetch(`${URL}${path}`, { ...init, headers: { ...headers, ...init?.headers } });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.clone().text()}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as unknown;
}

test("notification rows show actor, sentence, time, unread state; likes group; click marks read; load more", async ({
  page,
}) => {
  const email = uniqueEmail("notif");
  // Admin-created (confirmed) user: avoids the sign-up mail rate limit of the local auth service.
  const created = (await rest("/auth/v1/admin/users", {
    method: "POST",
    body: JSON.stringify({
      email,
      password: SEED_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: "Notif Tester", locale: "en" },
    }),
  })) as { id: string };
  const me = created.id;
  await signIn(page, email, SEED_PASSWORD);
  await expect(page).toHaveURL(/\/onboarding$/);
  await completeOnboarding(page);
  const actors = (await rest(
    "/rest/v1/profiles?select=id,display_name&display_name=not.is.null&limit=6",
  )) as {
    id: string;
    display_name: string;
  }[];
  expect(actors.length).toBeGreaterThanOrEqual(5);
  const likers = actors.slice(0, 5);
  const now = Date.now();
  const rows: object[] = likers.map((a, i) => ({
    user_id: me,
    actor_id: a.id,
    type: "like",
    read_at: null,
    data: { post_id: "11111111-1111-4111-8111-111111111111" },
    created_at: new Date(now - (i + 1) * 60_000).toISOString(),
  }));
  // 34 more single-row notifications (35 + 1 grouped row > one page of 30), older than the likes.
  for (let i = 0; i < 34; i++) {
    rows.push({
      user_id: me,
      actor_id: actors[5 % actors.length]!.id,
      type: "message",
      data: { conversation_id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}` },
      created_at: new Date(now - (10 + i) * 60_000).toISOString(),
      read_at: i < 30 ? new Date(now).toISOString() : null,
    });
  }
  await rest("/rest/v1/notifications", { method: "POST", body: JSON.stringify(rows) });

  await open(page, "/notifications");
  const list = page.getByTestId("notification-row");
  await expect(list.first()).toBeVisible();

  // Five likes on one post collapse into one row with a count, actor name, relative time and unread dot.
  const likeRow = list.filter({ hasText: "liked your post" });
  await expect(likeRow).toHaveCount(1);
  await expect(likeRow).toContainText(`${likers[0]!.display_name} and 4 others liked your post`);
  await expect(likeRow).toContainText(/minutes? ago/);
  await expect(likeRow).toHaveAttribute("data-unread", "true");
  await expect(likeRow.getByTestId("unread-dot")).toBeVisible();
  // Read rows: no dot.
  const readRow = list.filter({ hasText: "sent you a message" }).first();
  await expect(readRow).toHaveAttribute("data-unread", "false");
  await expect(readRow.getByTestId("unread-dot")).toHaveCount(0);

  // Pagination: the first page is 30 notifications (5 likes + 25 messages = 26 rows); "Load more" brings the other 9.
  await expect(list).toHaveCount(26);
  await page.screenshot({ path: `${EVIDENCE}/notifications-en-1280.png` });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.screenshot({ path: `${EVIDENCE}/notifications-en-375.png` });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByTestId("notifications-load-more").click();
  await expect(list).toHaveCount(35);
  await expect(page.getByTestId("notifications-load-more")).toHaveCount(0);

  // Vietnamese rendering (locale cookie), screenshots.
  await page.context().addCookies([{ name: "bsn_locale", value: "vi", url: page.url() }]);
  await open(page, "/notifications");
  await expect(list.filter({ hasText: "đã thích bài của bạn" })).toContainText("và 4 người khác");
  await expect(page.getByRole("heading", { name: "Hôm nay" })).toBeVisible();
  await page.screenshot({ path: `${EVIDENCE}/notifications-vi-1280.png` });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.screenshot({ path: `${EVIDENCE}/notifications-vi-375.png` });
  await page.setViewportSize({ width: 1280, height: 800 });

  // Click opens the target and marks the grouped row read; the header badge count drops.
  const badge = page.getByTestId("notification-badge");
  await expect(badge).toHaveAttribute("aria-label", /\(9\)/); // 5 likes + 4 unread messages
  await list.filter({ hasText: "đã thích bài của bạn" }).click();
  // The seeded post id does not exist: the post page says so instead of showing an empty feed.
  await expect(page).toHaveURL(/\/posts\/11111111-1111-4111-8111-111111111111$/);
  await expect(page.getByText("Không tìm thấy bài viết")).toBeVisible();
  await expect(badge).toHaveAttribute("aria-label", /\(4\)/);
  await open(page, "/notifications");
  await expect(list.filter({ hasText: "đã thích bài của bạn" })).toHaveAttribute(
    "data-unread",
    "false",
  );
});

test("a like from two people reads '1 other' and opens the post with its comments", async ({
  page,
}) => {
  const email = uniqueEmail("notifpost");
  const created = (await rest("/auth/v1/admin/users", {
    method: "POST",
    body: JSON.stringify({
      email,
      password: SEED_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: "Post Owner", locale: "en" },
    }),
  })) as { id: string };
  const me = created.id;
  await signIn(page, email, SEED_PASSWORD);
  await expect(page).toHaveURL(/\/onboarding$/);
  await completeOnboarding(page);
  const body = `Post for notification ${Date.now()}`;
  const [post] = (await rest("/rest/v1/posts", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ author_id: me, body }),
  })) as { id: string }[];
  const actors = (await rest(
    `/rest/v1/profiles?select=id,display_name&display_name=not.is.null&id=neq.${me}&limit=2`,
  )) as { id: string; display_name: string }[];
  const now = Date.now();
  await rest("/rest/v1/notifications", {
    method: "POST",
    body: JSON.stringify(
      actors.map((a, i) => ({
        user_id: me,
        actor_id: a.id,
        type: "like",
        data: { post_id: post!.id },
        created_at: new Date(now - (i + 1) * 60_000).toISOString(),
      })),
    ),
  });

  await open(page, "/notifications");
  const row = page.getByTestId("notification-row").filter({ hasText: "liked your post" });
  await expect(row).toContainText(`${actors[0]!.display_name} and 1 other liked your post`);
  await row.click();
  await expect(page).toHaveURL(new RegExp(`/posts/${post!.id}$`));
  const card = page.getByTestId("post-card");
  await expect(card).toContainText(body);
  await expect(card.getByRole("button", { expanded: true })).toBeVisible();
  await page.screenshot({ path: "../../docs/qa/evidence/ITA-155/post-from-notification-en.png" });
});
