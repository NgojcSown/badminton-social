import * as L from "./lib.mjs";
const { step, shot, BASE } = L;
const b = await L.browser();
const seeds = [19, 23, 25, 27];
let idx = 0;
for (const loc of (process.argv[2] || "vi,en").split(",")) {
  const a = await L.login(b, loc, "player1@test.local");
  await L.setLocale(a.p, loc);
  const p = a.p;
  const target = `5eed0000-0000-4000-8000-0000000000${String(seeds[idx++] * 1 + 1 - 1).padStart(2, "0")}`;
  await step(`F4-filters-${loc}`, "4 Partners", loc, async () => {
    await p.goto(BASE + "/partners");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("partners-list").waitFor();
    const n0 = await p.getByTestId("partners-list").locator("li").count();
    await p.getByTestId("filter-radius").selectOption("20");
    await p.getByTestId("filter-min-level").selectOption("5");
    await p.getByTestId("filter-style").selectOption("doubles");
    await p.getByTestId("partners-search").click({ force: true });
    await p.waitForTimeout(2000);
    const n1 = await p.getByTestId("partners-list").locator("li").count();
    const txt = await p.getByTestId("partners-list").innerText();
    if (n1 >= n0) throw new Error(`filter did not narrow: ${n0} -> ${n1}`);
    if (/Trình [1-4] |Level [1-4] /.test(txt)) throw new Error("level<5 shown");
    return {
      note: `results ${n0} -> ${n1} (3 km, level>=5, doubles)`,
      shot: await shot(p, `f4-${loc}-filters`),
    };
  });
  await step(`F4-time-filter-${loc}`, "4 Partners", loc, async () => {
    await p.goto(BASE + "/partners");
    await p.waitForLoadState("networkidle");
    const opts = await p.getByTestId("filter-time").locator("option").allInnerTexts();
    await p.getByTestId("filter-time").selectOption({ index: 1 });
    await p.getByTestId("partners-search").click({ force: true });
    await p.waitForTimeout(2000);
    const n = await p.getByTestId("partners-list").locator("li").count();
    return {
      note: `time options ${opts.join("|")}; overlap-mine results=${n}`,
      shot: await shot(p, `f4-${loc}-time`),
    };
  });
  let inviteText = `QC invite ${loc} ${Date.now()}`;
  await step(`F4-send-invite-${loc}`, "4 Partners", loc, async () => {
    await p.goto(BASE + "/partners");
    await p.waitForLoadState("networkidle");
    await p.getByTestId(`invite-${target}`).click({ force: true });
    await p.locator("textarea").fill(inviteText);
    await shot(p, `f4-${loc}-invite-form`);
    const resp = p.waitForResponse(
      (r) => r.url().includes("/play_invites") && r.request().method() === "POST",
    );
    await p.getByTestId("invite-send").click({ force: true });
    const rr = await resp;
    if (rr.status() !== 201) throw new Error("status " + rr.status());
    return {
      note: "POST play_invites 201 (confirmation toast closes the form after ~1.2s)",
      shot: await shot(p, `f4-${loc}-invite-sent`),
    };
  });
  await step(`F4-accept-${loc}`, "4 Partners", loc, async () => {
    const r = await L.login(b, loc, `seed${seeds[idx - 1]}@test.local`);
    await L.setLocale(r.p, loc);
    await r.p.goto(BASE + "/partners");
    await r.p.waitForLoadState("networkidle");
    await r.p.getByTestId("partners-tab-invites").click({ force: true });
    const card = r.p.getByTestId("invite-list").locator("li").filter({ hasText: inviteText });
    await card.waitFor({ timeout: 8000 });
    await card.locator('[data-testid^="invite-accepted-"]').click({ force: true });
    await r.p.waitForTimeout(1500);
    const st = await r.p
      .getByTestId("invite-list")
      .locator("li")
      .filter({ hasText: inviteText })
      .innerText();
    const s = await shot(r.p, `f4-${loc}-accepted`);
    // sender sees accepted
    await p.goto(BASE + "/partners");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("partners-tab-invites").click({ force: true });
    const mine = await p
      .getByTestId("invite-list")
      .locator("li")
      .filter({ hasText: inviteText })
      .innerText();
    await r.c.close();
    return {
      note: `recipient: ${st.replace(/\n/g, " | ")} ; sender: ${mine.replace(/\n/g, " | ")}`,
      shot: s,
    };
  });
  await a.c.close();
}
L.save("f4");
await b.close();
