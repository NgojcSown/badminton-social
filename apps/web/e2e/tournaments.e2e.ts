import { expect, test, type Browser, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

test.describe.configure({ timeout: 280_000 });

async function loginAs(browser: Browser, email: string): Promise<Page> {
  const ctx = await browser.newContext({ locale: "en-US" });
  const page = await ctx.newPage();
  await signInAndWait(page, email, SEED_PASSWORD);
  return page;
}

// Display names of seed1..seed8 (supabase/seed_r1.sql).
const SEED_NAMES = [
  "Nguyễn Minh Anh",
  "Trần Quốc Bảo",
  "Lê Thu Hà",
  "Phạm Đức Anh",
  "Hoàng Mai Linh",
  "Vũ Tuấn Kiệt",
  "Đặng Ngọc Lan",
  "Bùi Gia Huy",
];

const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

test("seeded tournaments are listed with their states", async ({ browser }) => {
  const p = await loginAs(browser, "player1@test.local");
  await open(p, "/tournaments");
  for (const n of ["Hà Nội Open 2026", "Sài Gòn Mùa Mưa Cup", "Cầu Giấy Doubles Open"]) {
    await expect(p.getByText(n)).toBeVisible();
  }
  await p.getByText("Hà Nội Open 2026").click();
  await expect(p.getByTestId("champion")).toBeVisible();
  await expect(p.getByTestId("bracket")).toBeVisible();
  await expect(p.getByTestId("tournament-match")).toHaveCount(15);
  await p.context().close();
});

test("organiser creates a tournament, 8 players register, bracket is generated, a score is confirmed", async ({
  browser,
}) => {
  const org = await loginAs(browser, "player1@test.local");
  const name = `E2E Cup ${Date.now()}`;
  await open(org, "/tournaments");
  await org.getByTestId("open-create-tournament").click({ force: true });
  await org.getByTestId("tournament-name").fill(name);
  await org.getByTestId("tournament-province").selectOption("01");
  await org.getByTestId("tournament-district").selectOption({ index: 1 });
  await org.getByTestId("tournament-startsOn").fill(day(10));
  await org.getByTestId("tournament-endsOn").fill(day(11));
  await org.getByTestId("tournament-maxEntries").fill("16");
  await org.getByTestId("tournament-submit").click({ force: true });
  await org.getByTestId("tournaments-tab-mine").click();
  await org.getByText(name).click();
  await org.getByTestId("open-registration").click({ force: true });
  await expect(org.getByTestId("open-registration")).toHaveCount(0);
  const url = org.url();

  for (let n = 1; n <= 8; n++) {
    const p = await loginAs(browser, `seed${n}@test.local`);
    await p.goto(url);
    await p.getByTestId("register-tournament").click({ force: true });
    await expect(p.getByTestId("my-entry")).toBeVisible();
    await p.context().close();
  }

  await org.reload();
  const approve = org.getByTestId("approve-entry");
  for (let i = 0; i < 8; i++) {
    await approve.first().click({ force: true });
    await expect(approve).toHaveCount(7 - i);
  }
  await expect(org.getByTestId("entry-list").getByRole("listitem")).toHaveCount(8);
  await org.getByTestId("generate-bracket").click({ force: true });
  await expect(org.getByTestId("group-1")).toBeVisible();
  await expect(org.getByTestId("group-2")).toBeVisible();
  await expect(org.getByTestId("tournament-match")).toHaveCount(15); // 12 group + 2 semis + final

  // The first group match: player A enters an invalid score (rejected), then a valid one; B confirms.
  const first = org.getByTestId("group-1").getByTestId("tournament-match").first();
  const aName = (await first.getByTestId("match-a").innerText()).trim();
  const bName = (await first.getByTestId("match-b").innerText()).trim();
  const emailOf = (label: string) => `seed${SEED_NAMES.indexOf(label) + 1}@test.local`;

  const a = await loginAs(browser, emailOf(aName));
  await a.goto(url);
  const aMatch = a.getByTestId("group-1").getByTestId("tournament-match").first();
  await aMatch.getByTestId("enter-score").click({ force: true });
  await a.getByTestId("score-1-a").fill("21");
  await a.getByTestId("score-1-b").fill("20");
  await a.getByTestId("score-2-a").fill("21");
  await a.getByTestId("score-2-b").fill("10");
  await a.getByTestId("score-submit").click({ force: true });
  await expect(a.getByTestId("score-form").getByRole("alert")).toBeVisible();
  await a.getByTestId("score-1-b").fill("17");
  await a.getByTestId("score-submit").click({ force: true });
  await expect(aMatch).toHaveAttribute("data-status", "awaiting_confirmation");

  const b = await loginAs(browser, emailOf(bName));
  await b.goto(url);
  const bMatch = b.getByTestId("group-1").getByTestId("tournament-match").first();
  await expect(bMatch.getByTestId("confirm-score")).toBeVisible();
  await bMatch.getByTestId("confirm-score").click({ force: true });
  await expect(bMatch).toHaveAttribute("data-status", "confirmed");
  await expect(b.getByTestId("standings").first()).toBeVisible();
  for (const pg of [org, a, b]) await pg.context().close();
});
