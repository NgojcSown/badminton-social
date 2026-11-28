import * as L from "./lib.mjs";
const { step, shot, BASE } = L;
const b = await L.browser();
for (const loc of (process.argv[2] || "vi,en").split(",")) {
  const U = await L.register(b, loc, "court");
  const p = U.p;
  await step(`F7-map-${loc}`, "7 Courts", loc, async () => {
    await p.goto(BASE + "/courts");
    await p.waitForLoadState("networkidle");
    await p.getByTestId("view-map").click({ force: true });
    await p.getByTestId("court-map").waitFor();
    await p.waitForTimeout(4000);
    const res = {};
    for (const prov of ["01", "79"]) {
      await p.getByTestId("filter-province").selectOption(prov);
      await p.waitForTimeout(3000);
      res[prov] = {
        markers: await p.getByTestId("map-marker").count(),
        count: await p.getByTestId("court-count").innerText(),
      };
    }
    const s = await shot(p, `f7-${loc}-map-hcm`);
    await p.getByTestId("filter-province").selectOption("01");
    await p.waitForTimeout(3000);
    const s2 = await shot(p, `f7-${loc}-map-hn`);
    if (!res["01"].markers || !res["79"].markers)
      throw new Error("no markers " + JSON.stringify(res));
    return { note: JSON.stringify(res), shot: s2 };
  });
  let courtUrl;
  await step(`F7-court-page-${loc}`, "7 Courts", loc, async () => {
    await p.goto(BASE + "/courts");
    await p.waitForLoadState("networkidle");
    await p
      .getByTestId("view-list")
      .click({ force: true })
      .catch(() => {});
    await p.getByTestId("court-item").first().waitFor();
    const name = (await p.getByTestId("court-item").first().innerText()).split("\n")[0];
    await p.getByTestId("court-item").first().locator("a").first().click();
    await p.waitForURL(/courts\//);
    await p.waitForLoadState("networkidle");
    courtUrl = p.url();
    return { note: "opened " + name, shot: await shot(p, `f7-${loc}-court-page`) };
  });
  await step(`F7-review-${loc}`, "7 Courts", loc, async () => {
    await p.goto(courtUrl);
    await p.waitForLoadState("networkidle");
    await p.getByTestId("rating-4").click({ force: true });
    await p.getByTestId("review-body").fill(`QC review ${loc} ${Date.now()}`);
    await p.getByTestId("review-submit").click({ force: true });
    await p.getByTestId("review-item").first().waitFor({ timeout: 8000 });
    const n = await p.getByTestId("review-item").count();
    const sum = await p
      .getByTestId("rating-summary")
      .innerText()
      .catch(() => "");
    return {
      note: `review shown; reviews=${n}; summary=${sum.replace(/\n/g, " ")}`,
      shot: await shot(p, `f7-${loc}-review`),
    };
  });
  await U.c.close();
}
await b.close();
