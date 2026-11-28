import * as L from "./lib.mjs";
const { step, shot, BASE } = L;
const b = await L.browser();
const loc = "en";
const c = await L.ctx(b, loc);
const p = await c.newPage();
const email = `qc-reset-${Date.now()}@test.local`;
await p.goto(BASE + "/sign-up");
await p.waitForLoadState("networkidle");
await p.locator("input").first().fill("Reset QC");
await p.getByTestId("email").fill(email);
await p.locator("input[type=password]").first().fill("Password123!");
await p.getByTestId("submit").click({ force: true });
await p.getByTestId("check-email").waitFor();
const m0 = await L.mailLink(email, "Confirm");
await p.goto(m0.link);
await p.waitForURL(/onboarding/);
await p.context().clearCookies();
await c.addCookies([{ name: "bsn_locale", value: loc, url: BASE }]);
await step("F1-reset-en", "1 Auth", loc, async () => {
  await p.goto(BASE + "/forgot-password");
  await p.waitForLoadState("networkidle");
  await shot(p, "f1-en-forgot");
  await p.getByTestId("email").fill(email);
  await p.getByTestId("submit").click({ force: true });
  let m;
  for (let i = 0; i < 20 && !m; i++) {
    const r = await (
      await fetch(`${L.MAILPIT}/api/v1/search?query=${encodeURIComponent("to:" + email)}`)
    ).json();
    m = r.messages.find((x) => /reset|recover|đặt lại/i.test(x.Subject));
    if (!m) await new Promise((r) => setTimeout(r, 1000));
  }
  if (!m) throw new Error("no reset mail");
  const f = await (await fetch(`${L.MAILPIT}/api/v1/message/${m.ID}`)).json();
  await p.goto(/href="([^"]+)"/.exec(f.HTML)[1].replaceAll("&amp;", "&"));
  await p.waitForURL(/reset-password/);
  const pws = p.locator("input[type=password]");
  for (let i = 0; i < (await pws.count()); i++) await pws.nth(i).fill("NewPassword456!");
  await shot(p, "f1-en-reset-form");
  await p.getByTestId("submit").click({ force: true });
  await p.waitForTimeout(5000);
  console.log(p.url(), (await p.locator("main, body").first().innerText()).slice(-300));
  await shot(p, "f1-en-reset-after");
  await p.waitForURL(/feed|sign-in/, { timeout: 15000 });
  return {
    note: "subject " + m.Subject + " -> " + p.url(),
    shot: await shot(p, "f1-en-reset-done"),
  };
});
await b.close();
