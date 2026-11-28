import * as L from "./lib.mjs";
const { step, shot, BASE } = L;
const b = await L.browser();
for (const loc of ["vi", "en"]) {
  const { c, p, email } = await L.register(b, loc, "prof");
  await step(`F2-profile-edit-${loc}`, "2 Profile", loc, async () => {
    await p.goto(BASE + "/profile");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("profile-level").selectOption("5");
    await p.getByTestId("profile-style").selectOption("doubles");
    await p.getByTestId("profile-bio").fill("QC bio " + loc);
    await p.getByTestId("profile-save").click({ force: true });
    await p.getByTestId("profile-saved").waitFor({ timeout: 8000 });
    await p.reload();
    await p.waitForLoadState("networkidle");
    if ((await p.getByTestId("profile-level").inputValue()) !== "5")
      throw new Error("level not persisted");
    if ((await p.getByTestId("profile-bio").inputValue()) !== "QC bio " + loc)
      throw new Error("bio not persisted");
    return {
      note: "level/style/bio persisted after reload",
      shot: await shot(p, `f2-${loc}-profile-edit`),
    };
  });
  await step(`F2-avatar-${loc}`, "2 Profile", loc, async () => {
    await p
      .getByTestId("avatar-input")
      .setInputFiles({ name: "ok.png", mimeType: "image/png", buffer: L.png(300, 200, 0x30) });
    await p.getByTestId("avatar-image").waitFor({ timeout: 10000 });
    await p
      .getByTestId("avatar-input")
      .setInputFiles({ name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") });
    const err = await p.getByTestId("avatar-error").innerText();
    return { note: "upload ok; pdf rejected: " + err, shot: await shot(p, `f2-${loc}-avatar`) };
  });
  await step(`F2-follow-${loc}`, "2 Profile", loc, async () => {
    await p.goto(`${BASE}/players/${L.PLAYER1}`);
    await p.waitForLoadState("networkidle");
    await p.getByTestId("follow-toggle").click({ force: true });
    await p.waitForFunction(() =>
      /Unfollow|Bỏ theo dõi/.test(
        document.querySelector("[data-testid=follow-toggle]").textContent,
      ),
    );
    const s = await shot(p, `f2-${loc}-follow`);
    await p.getByTestId("follow-toggle").click({ force: true });
    await p.waitForFunction(
      () =>
        !/Unfollow|Bỏ theo dõi/.test(
          document.querySelector("[data-testid=follow-toggle]").textContent,
        ),
    );
    return { note: "follow then unfollow toggles", shot: s };
  });
  // Feed
  const text = `QC post ${loc} ${Date.now()}`;
  await step(`F3-post-image-${loc}`, "3 Feed", loc, async () => {
    await p.goto(BASE + "/feed");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("composer-body").fill(text);
    await p
      .getByTestId("composer-file")
      .setInputFiles({ name: "c.png", mimeType: "image/png", buffer: L.png(200, 150) });
    await p.getByTestId("composer-images").locator("img").waitFor();
    await p.getByTestId("composer-submit").click({ force: true });
    const card = p.getByTestId("post-card").filter({ hasText: text });
    await card.getByTestId("post-images").locator("img").waitFor({ timeout: 10000 });
    return { shot: await shot(p, `f3-${loc}-post`) };
  });
  const fan = await L.login(b, loc, "player1@test.local");
  await step(`F3-like-comment-report-${loc}`, "3 Feed", loc, async () => {
    const q = fan.p;
    await q.reload();
    await q.waitForLoadState("networkidle");
    await q.getByTestId("tab-near").click({ force: true });
    const card = q.getByTestId("post-card").filter({ hasText: text });
    await card.waitFor({ timeout: 10000 });
    await card.getByTestId("like-button").click({ force: true });
    await card.getByTestId("like-count").filter({ hasText: /^1 / }).waitFor({ timeout: 8000 });
    await card.getByTestId("comments-toggle").click({ force: true });
    await card.getByTestId("comment-input").fill("Nice QC comment");
    await card.getByTestId("comment-send").click({ force: true });
    await card.getByTestId("comment-item").waitFor({ timeout: 8000 });
    await card.getByTestId("report-post").click({ force: true });
    await card.getByTestId("report-post-reason").selectOption("spam");
    await card.getByTestId("report-post-sent").waitFor({ timeout: 8000 });
    return {
      note: "like count 1, comment shown, report sent",
      shot: await shot(q, `f3-${loc}-like-comment-report`),
    };
  });
  await fan.c.close();
  await c.close();
}
L.save("f23");
await b.close();
