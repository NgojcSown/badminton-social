import * as L from "./lib.mjs";
const b = await L.browser();
const r = await L.login(b, "en", "seed15@test.local");
await L.setLocale(r.p, "en");
await r.p.goto(L.BASE + "/partners");
await r.p.waitForLoadState("networkidle");
await r.p.getByTestId("partners-tab-invites").click({ force: true });
const li = r.p.getByTestId("invite-list").locator("li").filter({ hasText: "Player One" }).first();
await li.locator('[data-testid^="invite-accepted-"]').click({ force: true });
await r.p.waitForTimeout(1500);
console.log(
  (
    await r.p
      .getByTestId("invite-list")
      .locator("li")
      .filter({ hasText: "Player One" })
      .first()
      .innerText()
  ).replace(/\n/g, " | "),
);
await L.shot(r.p, "m4-web-accept-of-mobile-invite");
await b.close();
