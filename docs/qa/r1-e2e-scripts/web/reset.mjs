import * as L from "./lib.mjs";
const b = await L.browser();
for (const loc of ["vi", "en"]) {
  const email = `qc-${loc}-reset-${Date.now()}@test.local`;
  const c = await L.ctx(b, loc);
  const p = await c.newPage();
  await L.step(`F1c-reset-${loc}`, "1c", loc, async () => {
    await p.goto(L.BASE + "/sign-up");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("email").fill(email);
    const pws = p.locator("input[type=password]");
    for (let i = 0; i < (await pws.count()); i++) await pws.nth(i).fill("Password123!");
    await p.locator("input").first().fill("QC reset");
    await p.getByTestId("submit").click({ force: true });
    const conf = await L.mailLink(email, "Xác nhận");
    await p.goto(conf.link);
    await p.waitForURL(/onboarding/);
    await p.context().clearCookies();
    await c.addCookies([{ name: "bsn_locale", value: loc, url: L.BASE }]);
    await p.goto(L.BASE + "/forgot-password");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("email").fill(email);
    await p.getByTestId("submit").click({ force: true });
    const r = await L.mailLink(email, "Reset your password");
    await p.goto(r.link);
    await p.waitForURL(/reset-password/);
    const q = p.locator("input[type=password]");
    for (let i = 0; i < (await q.count()); i++) await q.nth(i).fill("NewPassword456!");
    await L.shot(p, `f1c-${loc}-reset-form`);
    await p.getByTestId("submit").click({ force: true });
    await p.waitForURL(/feed|sign-in|onboarding/);
    const c2 = await L.ctx(b, loc);
    const p2 = await c2.newPage();
    await L.signIn(p2, email, "NewPassword456!");
    await p2.waitForURL(/feed|onboarding/);
    return {
      note: "reset link -> new password signs in; url " + p2.url(),
      shot: await L.shot(p, `f1c-${loc}-reset-done`),
    };
  });
}
await b.close();
