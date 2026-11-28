import * as L from "./lib.mjs";
const { step, shot, BASE } = L;
const b = await L.browser();
for (const loc of (process.argv[2] || "vi,en").split(",")) {
  const P1 = await L.login(b, loc, "player1@test.local");
  await L.setLocale(P1.p, loc);
  const ADM = await L.login(b, loc, "admin@test.local");
  await L.setLocale(ADM.p, loc);
  const X = await L.register(b, loc, "modx");
  const Y = await L.register(b, loc, "mody");
  const Z = await L.register(b, loc, "delz");
  for (const u of [X, Y, Z]) {
    await L.setLocale(u.p, loc);
  }
  await step(`F8-notifications-${loc}`, "8 Notifications", loc, async () => {
    await P1.p.goto(BASE + "/notifications");
    await P1.p.waitForLoadState("networkidle");
    await P1.p.getByTestId("notification-list").waitFor({ timeout: 8000 });
    const n0 = await P1.p.getByTestId("notification-list").locator("li").count();
    const s0 = await shot(P1.p, `f8-${loc}-notifications`);
    // realtime: X follows player1 and likes a post of player1
    await X.p.goto(`${BASE}/players/${L.PLAYER1}`);
    await X.p.waitForLoadState("networkidle");
    await X.p.getByTestId("follow-toggle").click({ force: true });
    await X.p.waitForTimeout(3000);
    const n1 = await P1.p.getByTestId("notification-list").locator("li").count();
    const top = (
      await P1.p.getByTestId("notification-list").locator("li").first().innerText()
    ).replace(/\n/g, " | ");
    return {
      note: `list ${n0} -> ${n1} items without reload after another user followed; newest: ${top}`,
      shot: await shot(P1.p, `f8-${loc}-notification-realtime`),
    };
  });
  const text = `QC modpost ${loc} ${Date.now()}`;
  const text2 = `QC banpost ${loc} ${Date.now()}`;
  const post = async (u, t) => {
    await u.p.goto(BASE + "/feed");
    await u.p.waitForLoadState("networkidle");
    await u.p.getByTestId("composer-body").fill(t);
    await u.p.getByTestId("composer-submit").click({ force: true });
    await u.p.getByTestId("post-card").filter({ hasText: t }).waitFor();
  };
  await post(X, text);
  await post(Y, text2);
  const report = async (t) => {
    await P1.p.goto(BASE + "/feed");
    await P1.p.waitForLoadState("networkidle");
    await P1.p.getByTestId("tab-near").click({ force: true });
    const c = P1.p.getByTestId("post-card").filter({ hasText: t });
    await c.waitFor({ timeout: 10000 });
    await c.getByTestId("report-post").click({ force: true });
    await c.getByTestId("report-post-reason").selectOption("spam");
    await c.getByTestId("report-post-sent").waitFor();
  };
  await report(text);
  await report(text2);
  await step(`F8-admin-hide-${loc}`, "8 Moderation", loc, async () => {
    await ADM.p.goto(BASE + "/admin/reports");
    await ADM.p.waitForLoadState("networkidle");
    const q = ADM.p.getByTestId("report-queue");
    await q.waitFor({ timeout: 8000 });
    const n0 = await ADM.p.getByTestId("report-item").count();
    const s0 = await shot(ADM.p, `f8-${loc}-admin-queue`);
    // identify report for our post via DB
    return { note: `queue has ${n0} open reports`, shot: s0 };
  });
  await b.contexts();
  await L.save("f8-" + loc);
  globalThis.ctxs = globalThis.ctxs || [];
  globalThis.ctxs.push({ loc, P1, ADM, X, Y, Z, text, text2 });
}
// reports are matched by DB lookups (done by caller)
console.log(
  JSON.stringify(globalThis.ctxs.map((c) => ({ loc: c.loc, text: c.text, text2: c.text2 }))),
);
const fs = await import("node:fs");
for (const c of globalThis.ctxs) {
  const { loc, P1, ADM, X, Y, Z, text, text2 } = c;
  const rid = async (t) => {
    const { execSync } = await import("node:child_process");
    return execSync(
      `docker exec supabase_db_badminton-social psql -U postgres -tAc "select r.id from reports r join posts p on p.id=r.target_id where p.body like '${t}%' and r.status='open' limit 1"`,
    )
      .toString()
      .trim();
  };
  await step(`F8-admin-hide-content-${loc}`, "8 Moderation", loc, async () => {
    const id = await rid(text);
    if (!id) throw new Error("report row not found");
    await ADM.p.goto(BASE + "/admin/reports");
    await ADM.p.waitForLoadState("networkidle");
    await ADM.p.getByTestId(`hide_content-${id}`).click({ force: true });
    await ADM.p.waitForTimeout(2000);
    const gone = (await ADM.p.getByTestId(`hide_content-${id}`).count()) === 0;
    await P1.p.goto(BASE + "/feed");
    await P1.p.waitForLoadState("networkidle");
    await P1.p.getByTestId("tab-near").click({ force: true });
    await P1.p.waitForTimeout(2000);
    const visible = await P1.p.getByTestId("post-card").filter({ hasText: text }).count();
    await X.p.goto(BASE + "/feed");
    await X.p.waitForLoadState("networkidle");
    const authorSees = await X.p.getByTestId("post-card").filter({ hasText: text }).count();
    if (!gone || visible)
      throw new Error(`queue item removed=${gone}, still visible to others=${visible}`);
    return {
      note: `report left queue; post hidden from other users (author still sees it: ${authorSees})`,
      shot: await shot(ADM.p, `f8-${loc}-admin-hidden`),
    };
  });
  await step(`F8-admin-ban-${loc}`, "8 Moderation", loc, async () => {
    const id = await rid(text2);
    if (!id) throw new Error("report row not found");
    await ADM.p.goto(BASE + "/admin/reports");
    await ADM.p.waitForLoadState("networkidle");
    await ADM.p.getByTestId(`ban_user-${id}`).click({ force: true });
    await ADM.p.waitForTimeout(2000);
    // banned user Y: try to act and to sign in again
    await Y.p.goto(BASE + "/feed");
    await Y.p.waitForLoadState("networkidle");
    await Y.p.waitForTimeout(1500);
    const urlY = Y.p.url();
    const bodyY = (await Y.p.locator("body").innerText()).slice(0, 300).replace(/\n/g, " | ");
    const sY = await shot(Y.p, `f8-${loc}-banned-session`);
    const c2 = await L.ctx(b, loc);
    const p2 = await c2.newPage();
    await L.signIn(p2, c.Y.email || "");
    await p2.waitForTimeout(3000);
    return {
      note: `banned user feed URL ${urlY}; page: ${bodyY}; fresh sign-in URL ${p2.url()}`,
      shot: sY,
    };
  });
  await step(`F8-delete-account-${loc}`, "8 Account deletion", loc, async () => {
    await Z.p.goto(BASE + "/profile");
    await Z.p.waitForLoadState("networkidle");
    await Z.p.getByTestId("delete-open").click({ force: true });
    await Z.p.getByTestId("delete-confirm-input").fill(loc === "vi" ? "XOA" : "DELETE");
    await shot(Z.p, `f8-${loc}-delete-confirm`);
    await Z.p.getByTestId("delete-confirm").click({ force: true });
    await Z.p.waitForURL(/sign-in/, { timeout: 10000 });
    const c2 = await L.ctx(b, loc);
    const p2 = await c2.newPage();
    await L.signIn(p2, Z.email);
    await p2.waitForTimeout(2500);
    const still = /feed/.test(p2.url());
    if (still) throw new Error("deleted user can still sign in");
    return {
      note: "redirected to /sign-in; re-sign-in rejected: " + p2.url(),
      shot: await shot(p2, `f8-${loc}-after-delete-signin`),
    };
  });
}
await b.close();
