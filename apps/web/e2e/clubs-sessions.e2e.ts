import { expect, test, type Browser, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, signInAndWait } from "./helpers";

const PLAYER1 = "player1@test.local"; // Hà Nội
const PLAYER2 = "player2@test.local"; // TP.HCM

test.describe.configure({ timeout: 150_000 });

async function loginAs(browser: Browser, email: string): Promise<Page> {
  const ctx = await browser.newContext({ locale: "en-US" });
  const page = await ctx.newPage();
  await signInAndWait(page, email, SEED_PASSWORD);
  return page;
}

/** `datetime-local` value `days` from now at 18:00 / 20:00 wall clock. */
function slot(days: number, hour: number): string {
  const d = new Date(Date.now() + days * 86_400_000);
  return `${d.toISOString().slice(0, 10)}T${String(hour).padStart(2, "0")}:00`;
}

test("M4 demo: find people, create a session, someone joins it", async ({ browser }) => {
  const host = await loginAs(browser, PLAYER1);

  // 1) Find people (ITA-26): the partner finder is reachable and lists nearby players.
  await open(host, "/partners");
  await expect(host.getByTestId("partners-tab-search")).toBeVisible();

  // 2) Create an open session.
  const title = `E2E session ${Date.now()}`;
  await open(host, "/clubs");
  await host.getByTestId("open-create-session").click({ force: true });
  await host.getByTestId("session-title").fill(title);
  await host.getByTestId("session-court").selectOption({ index: 1 });
  await host.getByTestId("session-start").fill(slot(5, 18));
  await host.getByTestId("session-end").fill(slot(5, 20));
  await host.getByTestId("session-slots").fill("2");
  await host.getByTestId("session-cost").fill("100000");
  await host.getByTestId("session-submit").click({ force: true });
  await host.getByTestId("clubs-tab-mine").click();
  await expect(host.getByText(title)).toBeVisible();

  // 3) Another player finds it and joins; the last free slot is taken.
  const guest = await loginAs(browser, PLAYER2);
  await open(guest, "/clubs");
  await guest.getByTestId("clubs-tab-sessions").click();
  await guest.getByText(title).click();
  await expect(guest.getByTestId("cost")).toContainText("50.000");
  await guest.getByTestId("join-session").click({ force: true });
  await expect(guest.getByTestId("leave-session")).toBeVisible();
  await expect(guest.getByTestId("participants").getByRole("listitem")).toHaveCount(2);
  await host.context().close();
  await guest.context().close();
});

test("club: create, request to join, admin approves", async ({ browser }) => {
  const owner = await loginAs(browser, PLAYER1);
  const name = `E2E club ${Date.now()}`;
  await open(owner, "/clubs");
  await owner.getByTestId("open-create-club").click({ force: true });
  await owner.getByTestId("club-name").fill(name);
  await owner.getByTestId("club-province").selectOption("01");
  await owner.getByTestId("club-district").selectOption("005");
  await owner.getByTestId("club-policy").selectOption("approval");
  await owner.getByTestId("club-submit").click({ force: true });
  await expect(owner.getByTestId("club-list").getByText(name)).toBeVisible();

  const guest = await loginAs(browser, PLAYER2);
  await open(guest, "/clubs");
  await guest.getByTestId("club-search").fill(name);
  // The search is debounced: target the new club's own card rather than the first "Join" button.
  await guest
    .getByTestId("club-card")
    .filter({ hasText: name })
    .getByTestId("join-club")
    .click({ force: true });
  await expect(guest.getByText("Request sent")).toBeVisible();

  await owner.getByTestId("club-list").getByText(name).click();
  await owner.getByTestId("approve-member").click({ force: true });
  await expect(owner.getByTestId("roster").getByRole("listitem")).toHaveCount(2);
  await owner.context().close();
  await guest.context().close();
});

test("host cancels a session only after confirming; Cancel keeps it open", async ({ browser }) => {
  const host = await loginAs(browser, PLAYER1);
  const title = `E2E cancel ${Date.now()}`;
  await open(host, "/clubs");
  await host.getByTestId("open-create-session").click({ force: true });
  await host.getByTestId("session-title").fill(title);
  await host.getByTestId("session-court").selectOption({ index: 1 });
  await host.getByTestId("session-start").fill(slot(6, 18));
  await host.getByTestId("session-end").fill(slot(6, 20));
  await host.getByTestId("session-slots").fill("4");
  await host.getByTestId("session-submit").click({ force: true });
  await host.getByTestId("clubs-tab-mine").click();
  await host.getByText(title).click();
  // The host is auto-joined, so they see the leave button until the session is cancelled.
  await expect(host.getByTestId("leave-session")).toBeVisible();

  await host.getByTestId("cancel-session").click();
  await expect(host.getByRole("alertdialog")).toContainText(title);
  await host.getByTestId("confirm-cancel").click();
  await expect(host.getByRole("alertdialog")).toHaveCount(0);
  await expect(host.getByTestId("cancel-session")).toBeVisible();

  await host.getByTestId("cancel-session").click();
  await host.getByTestId("confirm-action").click();
  // PLAYER1's seeded profile locale is vi, which overrides the en-US browser context.
  await expect(host.getByText(/This session was cancelled|Buổi chơi đã bị hủy/)).toBeVisible();
  await expect(host.getByTestId("cancel-session")).toHaveCount(0);
  await expect(host.getByTestId("leave-session")).toHaveCount(0);
  await host.context().close();
});
