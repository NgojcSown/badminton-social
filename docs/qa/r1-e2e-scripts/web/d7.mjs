import * as L from "./lib.mjs";
const b = await L.browser();
const c = await b.newContext();
const p = await c.newPage();
const errs = [];
p.on("console", (m) => {
  if (m.type() === "error") errs.push(m.text().slice(0, 120));
});
await L.step("D7-127-signup-hydrates", "D7", "en", async () => {
  await p.goto("http://127.0.0.1:3000/sign-in");
  await p.waitForLoadState("networkidle");
  await p.getByTestId("email").fill("player1@test.local");
  await p.getByTestId("password").fill(L.PW);
  await p.getByTestId("submit").click();
  await p.waitForURL(/\/feed$/, { timeout: 15000 });
  await p.goto("http://127.0.0.1:3000/messages");
  await p.waitForSelector("[data-testid=conversation-list]", { timeout: 15000 });
  const s = await L.shot(p, "d7-127-messages");
  return {
    note:
      "sign-in on 127.0.0.1:3000 -> feed -> /messages list renders; console errors: " +
      JSON.stringify(errs),
    shot: s,
  };
});
await b.close();
