import * as L from "./lib.mjs";
const b = await L.browser();
for (const loc of ["vi", "en"]) {
  const P1 = await L.login(b, loc, "player1@test.local");
  await L.setLocale(P1.p, loc);
  const t = `QC notif post ${loc} ${Date.now()}`;
  await P1.p.getByTestId("composer-body").fill(t);
  await P1.p.getByTestId("composer-submit").click({ force: true });
  await P1.p.getByTestId("post-card").filter({ hasText: t }).waitFor();
  const X = await L.register(b, loc, "notif");
  await X.p.getByTestId("tab-near").click({ force: true });
  const badge = async () =>
    (
      await P1.p
        .getByTestId("notification-badge")
        .innerText()
        .catch(() => "")
    ).replace(/\D/g, "");
  const before = await badge();
  const card = X.p.getByTestId("post-card").filter({ hasText: t });
  await card.waitFor({ timeout: 10000 });
  await card.getByTestId("like-button").click({ force: true });
  await P1.p.waitForTimeout(5000);
  const after = await badge();
  await L.shot(P1.p, `f8-${loc}-badge-realtime`);
  console.log(loc, "badge", before, "->", after);
  await P1.c.close();
  await X.c.close();
}
await b.close();
