import { chromium } from "@playwright/test";
const out = process.argv[2];
const COURT = "b00c0000-0000-4000-8000-000000000001";
const browser = await chromium.launch();
const runs = [
  { name: "booking-vi-375", locale: "vi-VN", vp: { width: 375, height: 812 }, scheme: "light" },
  { name: "booking-en-1280-dark", locale: "en-GB", vp: { width: 1280, height: 900 }, scheme: "dark" },
  { name: "booking-vi-1280", locale: "vi-VN", vp: { width: 1280, height: 900 }, scheme: "light" },
  { name: "booking-en-375-dark", locale: "en-GB", vp: { width: 375, height: 812 }, scheme: "dark" },
];
const report = {};
for (const r of runs) {
  const ctx = await browser.newContext({ locale: r.locale, viewport: r.vp, colorScheme: r.scheme });
  const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:3200/sign-in");
  await page.waitForLoadState("networkidle");
  await page.getByTestId("email").fill(r.locale === "vi-VN" ? "player1@test.local" : "player2@test.local");
  await page.getByTestId("password").fill("Password123!");
  await page.getByTestId("submit").click({ force: true });
  await page.waitForURL(/\/feed$/);
  await page.goto(`http://127.0.0.1:3200/courts/${COURT}`);
  await page.getByTestId("availability-grid").waitFor();
  const panel = page.getByTestId("booking-panel");
  await panel.scrollIntoViewIfNeeded();
  report[r.name] = await page.evaluate(() => {
    const fs = (el) => el && getComputedStyle(el).fontSize;
    const cells = [...document.querySelectorAll('[data-testid="slot"]')];
    const past = document.querySelector('[data-state="past"] [data-slot-state]');
    const grid = document.querySelector('[data-testid="availability-grid"] ul');
    const firstRowTop = cells[0]?.getBoundingClientRect().top;
    return {
      stateLabelPx: [...new Set(cells.map((c) => fs(c.querySelector("[data-slot-state]"))))],
      minCell: cells.reduce((m, c) => { const b = c.getBoundingClientRect(); return { w: Math.min(m.w, b.width), h: Math.min(m.h, b.height) }; }, { w: 1e9, h: 1e9 }),
      perRow: cells.filter((c) => c.getBoundingClientRect().top === firstRowTop).length,
      past: past ? { text: past.textContent, decoration: getComputedStyle(past).textDecorationLine, icon: !!past.querySelector("svg") } : null,
      dateChipPx: [...new Set([...document.querySelectorAll('[data-testid="date-strip"] button span:first-child')].map(fs))],
      stripMask: getComputedStyle(document.querySelector('[data-testid="date-strip"]')).maskImage || getComputedStyle(document.querySelector('[data-testid="date-strip"]')).webkitMaskImage,
      gridDisplay: getComputedStyle(grid).display,
      overflowingLabels: cells.filter((c) => c.scrollWidth > c.clientWidth).map((c) => c.dataset.slot),
      dateChipsOneLine: [...document.querySelectorAll('[data-testid="date-strip"] button span:first-child')].every((s) => s.getBoundingClientRect().height <= 21),
      // Worst case for every state label (vi + en) inside one real cell: is the text clipped?
      legendFit: (() => {
        const cell = cells[0]; const label = cell.querySelector("[data-slot-state]");
        const words = ["Trống","Đã đặt","Bảo trì","Của bạn","Đã qua","Chưa có giá","Đã chọn","Free","Booked","Blocked","Yours","Past","No price","Selected"];
        const keep = label.lastChild.textContent; const res = {};
        for (const w of words) { label.lastChild.textContent = w; res[w] = cell.scrollWidth <= cell.clientWidth; }
        label.lastChild.textContent = keep; return res;
      })(),
    };
  });
  await panel.screenshot({ path: `${out}/${r.name}.png` });
  await ctx.close();
}
console.log(JSON.stringify(report, null, 2));
await browser.close();
