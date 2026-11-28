import * as L from "./lib.mjs";
const { step, shot, BASE } = L;
const b = await L.browser();
for (const loc of (process.argv[2] || "vi,en").split(",")) {
  const A = await L.login(b, loc, "player1@test.local");
  await L.setLocale(A.p, loc);
  const B = await L.login(b, loc, "seed7@test.local");
  await L.setLocale(B.p, loc);
  const openChat = async (u, who) => {
    await u.p.goto(BASE + "/messages");
    await u.p.waitForLoadState("networkidle");
    await u.p.getByTestId("conversation-item").filter({ hasText: who }).first().click();
    await u.p.waitForURL(/messages\//);
    await u.p.waitForLoadState("networkidle");
  };
  const nameOf = async (e) => (
    await (await fetch("http://127.0.0.1:54321/rest/v1/rpc/x")).text(),
    e
  );
  await step(`F6-inbox-${loc}`, "6 Chat", loc, async () => {
    await A.p.goto(BASE + "/messages");
    await A.p.waitForLoadState("networkidle");
    await A.p.getByTestId("conversation-item").first().waitFor({ timeout: 8000 });
    return { shot: await shot(A.p, `f6-${loc}-inbox`) };
  });
  await shot(A.p, `f6-${loc}-inbox-error`);
  await step(`F6-open-${loc}`, "6 Chat", loc, async () => {
    const url = BASE + "/messages/c0c0c0c0-0000-4000-8000-000000000003";
    await A.p.goto(url);
    await A.p.waitForLoadState("networkidle");
    await B.p.goto(url);
    await B.p.waitForLoadState("networkidle");
    await A.p.getByTestId("chat-input").waitFor({ timeout: 8000 });
    return {
      note: "thread opened directly by URL (inbox list broken, see D)",
      shot: await shot(A.p, `f6-${loc}-thread`),
    };
  });
  const msg = `QC realtime ${loc} ${Date.now()}`;
  await step(`F6-realtime-${loc}`, "6 Chat", loc, async () => {
    await A.p.waitForLoadState("networkidle");
    await B.p.waitForLoadState("networkidle");
    const t0 = Date.now();
    await A.p.getByTestId("chat-input").fill(msg);
    await A.p.getByTestId("chat-send").click({ force: true });
    await B.p.getByTestId("message").filter({ hasText: msg }).waitFor({ timeout: 10000 });
    const dt = Date.now() - t0;
    return {
      note: `B received without reload in ${dt} ms`,
      shot: await shot(B.p, `f6-${loc}-realtime-b`),
    };
  });
  await step(`F6-image-${loc}`, "6 Chat", loc, async () => {
    await B.p
      .getByTestId("chat-file")
      .setInputFiles({ name: "p.png", mimeType: "image/png", buffer: L.png(240, 160, 0x55) });
    await A.p.getByTestId("message").locator("img").last().waitFor({ timeout: 15000 });
    const ok = await A.p
      .getByTestId("message")
      .locator("img")
      .last()
      .evaluate((i) => i.complete && i.naturalWidth > 0)
      .catch(() => false);
    return {
      note: `image message delivered to A; renders=${ok}`,
      shot: await shot(A.p, `f6-${loc}-image-a`),
    };
  });
  await step(`F6-block-${loc}`, "6 Chat", loc, async () => {
    await A.p.getByTestId("block-toggle").click({ force: true });
    await A.p.waitForTimeout(1500);
    const blockedLabel = await A.p.getByTestId("block-toggle").innerText();
    await B.p.getByTestId("chat-input").fill("should fail " + loc);
    await B.p.getByTestId("chat-send").click({ force: true });
    await B.p.getByTestId("chat-error").waitFor({ timeout: 8000 });
    const err = await B.p.getByTestId("chat-error").innerText();
    const sb = await shot(B.p, `f6-${loc}-blocked-b`);
    // A cannot message either
    await A.p.getByTestId("chat-input").fill("A to blocked");
    await A.p.getByTestId("chat-send").click({ force: true });
    await A.p.waitForTimeout(1500);
    const aerr = await A.p.getByTestId("chat-error").count();
    await A.p.getByTestId("block-toggle").click({ force: true });
    await A.p.waitForTimeout(1500); // unblock to restore seed state
    return {
      note: `block toggle label now "${blockedLabel}"; B send error: "${err}"; A send error shown: ${aerr > 0}; unblocked afterwards`,
      shot: sb,
    };
  });
  await step(`F6-report-${loc}`, "6 Chat", loc, async () => {
    await A.p.getByTestId("report-conversation").click({ force: true });
    await A.p.waitForTimeout(1500);
    return { note: "report clicked", shot: await shot(A.p, `f6-${loc}-report`) };
  });
  await A.c.close();
  await B.c.close();
}
await b.close();
