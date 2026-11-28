import * as L from "./lib.mjs";
const { step, shot, BASE } = L;
const b = await L.browser();
const slot = (d, h) => {
  const x = new Date(Date.now() + d * 86400000);
  return `${x.toISOString().slice(0, 10)}T${String(h).padStart(2, "0")}:00`;
};
const score = process.argv[3] || "21-13";
const locs = (process.argv[2] || "vi,en").split(",");
for (const loc of locs) {
  const A = await L.login(b, loc, "player1@test.local");
  await L.setLocale(A.p, loc);
  const B = await L.register(b, loc, "clubB");
  const C = await L.register(b, loc, "clubC");
  const club = `QC club ${loc} ${Date.now()}`;
  const title = `QC session ${loc} ${Date.now()}`;
  await step(`F5-club-create-join-${loc}`, "5 Clubs", loc, async () => {
    await A.p.goto(BASE + "/clubs");
    await A.p.waitForLoadState("networkidle");
    await A.p.getByTestId("open-create-club").click({ force: true });
    await A.p.getByTestId("club-name").fill(club);
    await A.p.getByTestId("club-province").selectOption("01");
    await A.p.getByTestId("club-district").selectOption("005");
    await A.p.getByTestId("club-policy").selectOption("approval");
    await A.p.getByTestId("club-submit").click({ force: true });
    await A.p.getByTestId("club-list").getByText(club).waitFor({ timeout: 10000 });
    await B.p.goto(BASE + "/clubs");
    await B.p.waitForLoadState("networkidle");
    await L.setLocale(B.p, loc);
    await B.p.getByTestId("club-search").fill(club);
    await B.p.waitForTimeout(1500);
    await B.p.getByTestId("join-club").click({ force: true });
    await B.p.waitForTimeout(1500);
    const s1 = await shot(B.p, `f5-${loc}-club-request`);
    await A.p.getByTestId("club-list").getByText(club).click();
    await A.p.waitForLoadState("networkidle");
    await A.p.getByTestId("approve-member").click({ force: true });
    await A.p.getByTestId("roster").getByRole("listitem").nth(1).waitFor({ timeout: 8000 });
    return {
      note: "club created (approval), B requested, owner approved -> roster 2",
      shot: await shot(A.p, `f5-${loc}-club-approved`),
    };
  });
  let sessionUrl;
  await step(`F5-session-create-${loc}`, "5 Clubs", loc, async () => {
    await A.p.goto(BASE + "/clubs");
    await A.p.waitForLoadState("networkidle");
    await A.p.getByTestId("open-create-session").click({ force: true });
    await A.p.getByTestId("session-title").fill(title);
    await A.p.getByTestId("session-court").selectOption({ index: 1 });
    await A.p.getByTestId("session-start").fill(slot(5, 18));
    await A.p.getByTestId("session-end").fill(slot(5, 20));
    await A.p.getByTestId("session-slots").fill("2");
    await A.p.getByTestId("session-cost").fill("100000");
    await A.p.getByTestId("session-submit").click({ force: true });
    await A.p.getByTestId("clubs-tab-mine").click({ force: true });
    await A.p.getByText(title).click();
    await A.p.waitForURL(/\/sessions\//);
    await A.p.waitForLoadState("networkidle");
    sessionUrl = A.p.url();
    return {
      note: "session created: 2 slots, 100.000 ₫",
      shot: await shot(A.p, `f5-${loc}-session-created`),
    };
  });
  const open = async (u) => {
    await u.p.goto(sessionUrl);
    await u.p.waitForLoadState("networkidle");
    await L.setLocale(u.p, loc);
  };
  await step(`F5-session-join-${loc}`, "5 Clubs", loc, async () => {
    await open(B);
    await B.p.getByTestId("join-session").click({ force: true });
    await B.p.getByTestId("leave-session").waitFor({ timeout: 8000 });
    const cost = (await B.p.locator("main").innerText())
      .split("\n")
      .filter((l) => /₫/.test(l))
      .join(" ");
    return {
      note: "B joined; " + cost.replace(/\n/g, " "),
      shot: await shot(B.p, `f5-${loc}-session-joined`),
    };
  });
  await step(`F5-waitlist-${loc}`, "5 Clubs", loc, async () => {
    await open(C);
    await C.p.getByTestId("join-session").click({ force: true });
    await C.p.getByTestId("waitlist").waitFor({ timeout: 8000 });
    const wl = await C.p.getByTestId("waitlist").innerText();
    const s = await shot(C.p, `f5-${loc}-waitlist`);
    await B.p.reload();
    await B.p.waitForLoadState("networkidle");
    await B.p.getByTestId("leave-session").click({ force: true });
    await B.p.waitForTimeout(2500);
    await C.p.reload();
    await C.p.waitForLoadState("networkidle");
    const parts = await C.p.getByTestId("participants").innerText();
    if (!C.p.url() || (await C.p.getByTestId("leave-session").count()) === 0)
      throw new Error("C not promoted; participants: " + parts);
    const wl2 = await C.p.getByTestId("waitlist").count();
    return {
      note: `C on waitlist (${wl.replace(/\n/g, ",")}); after B left C promoted (waitlist element count ${wl2}); roster: ${parts.replace(/\n/g, ",")}`,
      shot: await shot(C.p, `f5-${loc}-promoted`),
    };
  });
  await step(`F5-match-record-confirm-${loc}`, "5 Clubs", loc, async () => {
    const played = `${BASE}/sessions/a5e55100-0000-4000-8000-000000000004`;
    await A.p.goto(played);
    await A.p.waitForLoadState("networkidle");
    await A.p.getByTestId("record-match").click({ force: true });
    const pickByLabel = async (tid, re) => {
      const sel = A.p.getByTestId(tid);
      const opts = await sel.locator("option").all();
      for (const o of opts) {
        if (re.test(await o.innerText())) {
          await sel.selectOption({ index: opts.indexOf(o) });
          return;
        }
      }
      throw new Error("no option " + re + " in " + tid);
    };
    const names = await A.p.getByTestId("side-a-1").locator("option").allInnerTexts();
    // side A: player1 + 2nd, side B: other two
    await A.p.getByTestId("side-a-1").selectOption({ index: 2 });
    await A.p.getByTestId("side-b-0").selectOption({ index: 3 });
    await A.p.getByTestId("side-b-1").selectOption({ index: 4 });
    const sA1 = await A.p.getByTestId("side-a-1").locator("option:checked").innerText(),
      sB0 = await A.p.getByTestId("side-b-0").locator("option:checked").innerText();
    await A.p.getByTestId("game-0-a").fill(score.split("-")[0]);
    await A.p.getByTestId("game-0-b").fill(score.split("-")[1]);
    await shot(A.p, `f5-${loc}-record-form`);
    await A.p.getByTestId("match-submit").click({ force: true });
    await A.p.waitForTimeout(2500);
    const matches = await A.p.getByTestId("matches").innerText();
    // find opponent email from names list: login as seed1/seed3/seed5 until confirm button available
    let confirmed = "";
    for (const e of ["seed1", "seed3", "seed5"]) {
      const o = await L.login(b, loc, `${e}@test.local`);
      await L.setLocale(o.p, loc);
      await o.p.goto(played);
      await o.p.waitForLoadState("networkidle");
      const li = o.p.getByTestId("matches").locator("li").filter({ hasText: score });
      if (await li.getByTestId("confirm-match").count()) {
        await li.getByTestId("confirm-match").click({ force: true });
        await o.p.waitForTimeout(2000);
        confirmed =
          e +
          ": " +
          (
            await o.p.getByTestId("matches").locator("li").filter({ hasText: score }).innerText()
          ).replace(/\n/g, " | ");
        await shot(o.p, `f5-${loc}-match-confirmed`);
        await o.c.close();
        break;
      }
      await o.c.close();
    }
    if (!confirmed) throw new Error("no opponent could confirm");
    return {
      note: `recorded ${score} (pending). Opponent confirm -> ${confirmed}`,
      shot: `f5-${loc}-match-confirmed.png`,
    };
  });
  await A.c.close();
  await B.c.close();
  await C.c.close();
}
L.save("f5-" + locs.join(""));
await b.close();
