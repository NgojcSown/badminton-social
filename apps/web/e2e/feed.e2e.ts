import { deflateSync } from "node:zlib";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, postAction, signInAndWait } from "./helpers";

const SEED1 = "seed1@test.local"; // Hà Nội, followed by player1
const PLAYER1 = "player1@test.local"; // Hà Nội, follows seed1
const PLAYER2 = "player2@test.local"; // TP.HCM, follows nobody
const ADMIN = "admin@test.local";

test.describe.configure({ timeout: 150_000 });

async function loginAs(browser: Browser, email: string): Promise<Page> {
  const ctx = await browser.newContext({ locale: "en-US" });
  const page = await ctx.newPage();
  await signInAndWait(page, email, SEED_PASSWORD);
  await open(page, "/feed");
  return page;
}

/** A valid solid-colour PNG built without a browser canvas (large canvases can hang headless Chromium). */
function pngBuffer(w = 64, h = 48): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), 8 + data.length);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 0x7f)]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

test("post with image reaches followers and same-province Near me, not other provinces", async ({
  browser,
}) => {
  const text = `E2E post ${Date.now()}`;
  const author = await loginAs(browser, SEED1);
  const png = pngBuffer();
  await author.getByTestId("composer-body").fill(text);
  await author.getByTestId("composer-file").setInputFiles({
    name: "court.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect(author.getByTestId("composer-images").locator("img")).toHaveCount(1);
  await author.getByTestId("composer-submit").click({ force: true });
  const mine = author.getByTestId("post-card").filter({ hasText: text });
  await expect(mine).toBeVisible();
  await expect(mine.getByTestId("post-images").locator("img")).toHaveCount(1);
  const src = await mine.getByTestId("post-images").locator("img").getAttribute("src");
  expect((await author.request.get(src!)).status()).toBe(200);

  const follower = await loginAs(browser, PLAYER1);
  const card = follower.getByTestId("post-card").filter({ hasText: text });
  await expect(card).toBeVisible();
  await expect(card.getByTestId("post-images").locator("img")).toHaveCount(1);
  await follower.getByTestId("tab-near").click({ force: true });
  await expect(follower.getByTestId("post-card").filter({ hasText: text })).toBeVisible();

  const other = await loginAs(browser, PLAYER2);
  await other.getByTestId("tab-near").click({ force: true });
  await expect(other.getByTestId("post-card").first()).toBeVisible();
  await expect(other.getByTestId("post-card").filter({ hasText: text })).toHaveCount(0);

  // Author can edit and delete; others get neither menu item.
  await card.getByTestId("post-menu").click({ force: true });
  await expect(card.getByTestId("report-post")).toBeVisible();
  await expect(card.getByTestId("edit-post")).toHaveCount(0);
  await expect(card.getByTestId("delete-post")).toHaveCount(0);
  await postAction(mine, "edit-post");
  await mine.getByTestId("edit-body").fill(`${text} (edited)`);
  await mine.getByTestId("edit-save").click({ force: true });
  await expect(
    author.getByTestId("post-card").filter({ hasText: `${text} (edited)` }),
  ).toBeVisible();
  const doomed = author.getByTestId("post-card").filter({ hasText: text });
  await postAction(doomed, "delete-post");
  // Cancel keeps the post; confirming deletes it.
  await author.getByTestId("confirm-cancel").click();
  await expect(doomed).toBeVisible();
  await postAction(doomed, "delete-post");
  await author.getByTestId("confirm-action").click();
  await expect(author.getByTestId("post-card").filter({ hasText: text })).toHaveCount(0);
  await follower.reload();
  await follower.waitForLoadState("networkidle");
  await expect(follower.getByTestId("post-card").filter({ hasText: text })).toHaveCount(0);
  for (const p of [author, follower, other]) await p.context().close();
});

test("like is idempotent per user, comments take one level of replies, reports reach the admin", async ({
  browser,
}) => {
  const text = `E2E social ${Date.now()}`;
  const author = await loginAs(browser, SEED1);
  await author.getByTestId("composer-body").fill(text);
  await author.getByTestId("composer-submit").click({ force: true });
  await expect(author.getByTestId("post-card").filter({ hasText: text })).toBeVisible();

  const fan = await loginAs(browser, PLAYER1);
  const card = fan.getByTestId("post-card").filter({ hasText: text });
  await card.getByTestId("like-button").click({ force: true });
  await expect(card.getByTestId("like-count")).toHaveText(/^1 (likes|lượt thích)$/);
  await fan.reload();
  await fan.waitForLoadState("networkidle");
  const again = fan.getByTestId("post-card").filter({ hasText: text });
  await expect(again.getByTestId("like-button")).toHaveAttribute("aria-pressed", "true");
  await expect(again.getByTestId("like-count")).toHaveText(/^1 (likes|lượt thích)$/);
  await again.getByTestId("like-button").click({ force: true });
  await expect(again.getByTestId("like-count")).toHaveText(/^0 (likes|lượt thích)$/);

  await again.getByTestId("comments-toggle").click({ force: true });
  await again.getByTestId("comment-input").fill("Nice one!");
  await again.getByTestId("comment-send").click({ force: true });
  await expect(again.getByTestId("comment-item")).toHaveCount(1);
  await again.getByTestId("reply-button").click({ force: true });
  await again.getByTestId("comment-input").fill("Thanks for the reply");
  await again.getByTestId("comment-send").click({ force: true });
  await expect(again.getByTestId("reply-item")).toHaveCount(1);
  await expect(again.getByTestId("reply-button")).toHaveCount(1); // replies cannot be replied to
  await expect(again.getByTestId("comment-count")).toHaveText(/^2 (comments|bình luận)$/);

  await postAction(again, "report-post");
  await again.getByTestId("report-post-reason").selectOption("spam");
  await expect(again.getByTestId("report-post-sent")).toBeVisible();

  const admin = await loginAs(browser, ADMIN);
  await open(admin, "/admin/reports");
  await expect(
    admin
      .getByTestId("report-item")
      .filter({ hasText: /Post|Bài viết/ })
      .first(),
  ).toBeVisible();

  await postAction(author.getByTestId("post-card").filter({ hasText: text }), "delete-post");
  for (const p of [author, fan, admin]) await p.context().close();
});

test("keyword filter: hint while typing (accent-less too), the post still publishes and is auto-reported", async ({
  browser,
}) => {
  const author = await loginAs(browser, SEED1);
  const text = `ca do bong da ${Date.now()}`;
  await author.getByTestId("composer-body").fill(text);
  await expect(author.getByTestId("composer-filter-notice")).toBeVisible();
  await author.getByTestId("composer-submit").click({ force: true });
  await expect(author.getByTestId("post-card").filter({ hasText: text })).toBeVisible();

  const admin = await loginAs(browser, ADMIN);
  await open(admin, "/admin/reports");
  await expect(admin.getByText("auto-flag: cá độ").first()).toBeVisible();

  await postAction(author.getByTestId("post-card").filter({ hasText: text }), "delete-post");
  for (const p of [author, admin]) await p.context().close();
});
