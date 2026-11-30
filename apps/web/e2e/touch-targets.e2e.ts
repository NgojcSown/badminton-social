import { expect, test, type Page } from "@playwright/test";
import { SEED_PASSWORD, open, openUserMenu, signInAndWait } from "./helpers";

/** UX-018 / WCAG 2.5.8: no interactive element under 24x24 px at 375 px (inline text links are exempt). */
const MIN = 24;
const AIM = 44;
const PAGES = ["/feed", "/partners", "/clubs", "/courts"];

interface Small {
  desc: string;
  w: number;
  h: number;
}

async function measure(page: Page): Promise<Small[]> {
  return page.evaluate(() => {
    const sel =
      "a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=menuitem], [role=checkbox], [role=switch]";
    const out: { desc: string; w: number; h: number }[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || style.display === "none") continue;
      let r = el.getBoundingClientRect();
      if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) {
        // The control is judged by its label hit area when a label wraps it or targets it.
        const lbl =
          el.closest("label") ?? (el.id ? document.querySelector(`label[for="${el.id}"]`) : null);
        // The control itself must be >= 24 px; the 44 px aim is judged on the label.
        if (lbl && r.width >= 24 && r.height >= 24) r = lbl.getBoundingClientRect();
      }
      // A stretched link (W11: `after:absolute after:inset-0` on a card title) is hit anywhere on its
      // positioned ancestor, so the card is the target, not the text box.
      const after = getComputedStyle(el, "::after");
      if (
        el instanceof HTMLAnchorElement &&
        after.content !== "none" &&
        after.position === "absolute" &&
        after.top === "0px" &&
        after.left === "0px" &&
        after.right === "0px" &&
        after.bottom === "0px" &&
        el.offsetParent
      )
        r = el.offsetParent.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      // Skip links are visually hidden until focused.
      if (el instanceof HTMLAnchorElement && el.getAttribute("href")?.startsWith("#")) continue;
      // Inline links in running text are exempt: an anchor whose parent block has other text around it.
      if (el instanceof HTMLAnchorElement) {
        const parent = el.parentElement;
        const own = (parent?.textContent ?? "").trim();
        const mine = (el.textContent ?? "").trim();
        if (parent && own.length > mine.length + 8 && style.display === "inline") continue;
      }
      if (r.width < 44 || r.height < 44) {
        const label = (
          el.getAttribute("aria-label") ??
          el.textContent ??
          el.getAttribute("data-testid") ??
          ""
        )
          .trim()
          .slice(0, 30);
        out.push({
          desc: `${el.tagName.toLowerCase()}[${label}]`,
          w: Math.round(r.width * 10) / 10,
          h: Math.round(r.height * 10) / 10,
        });
      }
    }
    return out;
  });
}

/** Switches the UI language through the header menu (it also saves it on the profile) and checks it took effect. */
async function useLocale(page: Page, locale: "vi" | "en") {
  if ((await page.locator("html").getAttribute("lang")) !== locale) {
    await openUserMenu(page);
    await page.getByTestId(`language-${locale}`).click();
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await page.waitForTimeout(1500); // let the profile save finish
    await page.reload();
    await page.waitForLoadState("networkidle");
  }
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

for (const locale of ["vi", "en"] as const) {
  test(`touch targets at 375 px (${locale})`, async ({ browser }) => {
    const ctx = await browser.newContext({
      locale: locale === "vi" ? "vi-VN" : "en-US",
      viewport: { width: 375, height: 800 },
    });
    await ctx.addCookies([
      { name: "bsn_locale", value: locale, url: test.info().project.use.baseURL! },
    ]);
    const page = await ctx.newPage();
    await signInAndWait(page, "player1@test.local", SEED_PASSWORD);
    await useLocale(page, locale);
    const report: string[] = [];
    const failures: string[] = [];
    for (const path of PAGES) {
      await open(page, path);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      for (const s of await measure(page)) {
        const line = `${path} ${s.desc} ${s.w}x${s.h}`;
        if (s.w < MIN || s.h < MIN) failures.push(line);
        else report.push(line);
      }
    }
    console.log(`[${locale}] under 44 px but >= 24 px: ${report.length}\n${report.join("\n")}`);
    expect(failures, `interactive elements under ${MIN}x${MIN}px (aim ${AIM})`).toEqual([]);
    if (locale === "en") await useLocale(page, "vi"); // restore the seed account's language
    await ctx.close();
  });
}
