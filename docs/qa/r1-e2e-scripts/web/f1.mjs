import * as L from "./lib.mjs";
const { step, shot, BASE } = L;
const b = await L.browser();
for (const loc of ["vi", "en"]) {
  const c = await L.ctx(b, loc);
  const p = await c.newPage();
  const email = `qc-${loc}-${Date.now()}@test.local`;
  await step(`F1-signup-${loc}`, "1 Auth", loc, async () => {
    await p.goto(BASE + "/sign-up");
    await p.waitForLoadState("networkidle");
    await shot(p, `f1-${loc}-signup-form`);
    await p.getByTestId("email").fill(email);
    const pws = p.locator("input[type=password]");
    const n = await pws.count();
    for (let i = 0; i < n; i++) await pws.nth(i).fill("Password123!");
    await p
      .locator("input")
      .first()
      .fill("QC " + loc);
    await p.getByTestId("submit").click({ force: true });
    await p.getByTestId("check-email").waitFor({ timeout: 8000 });
    return {
      note: "check-email screen shown",
      shot: await shot(p, `f1-${loc}-signup-check-email`),
    };
  });
  await step(`F1-confirm-${loc}`, "1 Auth", loc, async () => {
    const { link, subject } = await L.mailLink(email, "");
    await p.goto(link);
    await p.waitForURL(/onboarding|feed/);
    return {
      note: `mail subject "${subject}" -> ${p.url()}`,
      shot: await shot(p, `f1-${loc}-after-confirm`),
    };
  });
  await step(`F1-onboarding-${loc}`, "2 Profile", loc, async () => {
    if (!/onboarding/.test(p.url())) await p.goto(BASE + "/onboarding");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("profile-level").selectOption("4");
    await p.getByTestId("profile-district").selectOption("005");
    await shot(p, `f1-${loc}-onboarding`);
    await p.getByTestId("profile-save").click({ force: true });
    await p.waitForURL(/\/feed$/);
    return { shot: await shot(p, `f1-${loc}-feed-first`) };
  });
  await step(`F1-signout-${loc}`, "1 Auth", loc, async () => {
    const btn = p.getByRole("button", { name: /đăng xuất|sign out/i });
    await btn.first().click();
    await p.waitForURL(/sign-in/);
    return { shot: await shot(p, `f1-${loc}-signed-out`) };
  });
  await step(`F1-signin-${loc}`, "1 Auth", loc, async () => {
    await L.signIn(p, email);
    await p.waitForURL(/\/feed$/);
  });
  await step(`F1-reset-${loc}`, "1 Auth", loc, async () => {
    await p.context().clearCookies();
    await c.addCookies([{ name: "bsn_locale", value: loc, url: BASE }]);
    await p.goto(BASE + "/forgot-password");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("email").fill(email);
    await p.getByTestId("submit").click({ force: true });
    const { link } = await L.mailLink(email, "");
    // pick recovery mail specifically
    const r = await (
      await fetch(`${L.MAILPIT}/api/v1/search?query=${encodeURIComponent("to:" + email)}`)
    ).json();
    const m = r.messages.find((x) => /đặt lại|reset|recover/i.test(x.Subject));
    if (!m) throw new Error("no reset mail: " + r.messages.map((x) => x.Subject));
    const f = await (await fetch(`${L.MAILPIT}/api/v1/message/${m.ID}`)).json();
    const lk = /href="([^"]+)"/.exec(f.HTML)[1].replaceAll("&amp;", "&");
    await p.goto(lk);
    await p.waitForURL(/reset-password/);
    const pws = p.locator("input[type=password]");
    const n = await pws.count();
    for (let i = 0; i < n; i++) await pws.nth(i).fill("NewPassword456!");
    await shot(p, `f1-${loc}-reset-form`);
    await p.getByTestId("submit").click({ force: true });
    await p.waitForURL(/feed|sign-in/);
    return { note: "reset ok -> " + p.url(), shot: await shot(p, `f1-${loc}-reset-done`) };
  });
  await step(`F1-seed-signin-${loc}`, "1 Auth", loc, async () => {
    const c2 = await L.ctx(b, loc);
    const p2 = await c2.newPage();
    await L.signIn(p2, "player1@test.local");
    await p2.waitForURL(/\/feed$/);
    const s = await shot(p2, `f1-${loc}-player1-feed`);
    await c2.close();
    return { shot: s };
  });
  await c.close();
}
L.save("f1");
await b.close();
