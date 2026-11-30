# Liquid Glass design review A: web shell (ITA-139)

Reviewer: Liam (Designer). Build: commit `f720fb1` (ITA-131) plus the working tree at 2026-11-28 23:30 (others' uncommitted edits touch only admin page and nav strings). Prod build on port 3300, signed in as player1, Playwright at 1280 and 375, vi and en, light, dark, and "Reduce transparency" on (light). Server stopped afterwards. Scripts: `review/A-web-shell/capture.mjs`, `capture-dialog.mjs`; raw numbers: `review/A-web-shell/measurements.json`.

## Verdict: **NOT YET SIGN-OFF**, 3 major gaps (no blockers), 6 minors

The glass itself is right: levels, 92 % menu, one-line "Reduce transparency", contrast, no layout shift, blur cap. The majors are focus and responsive-header issues, all small fixes. Sign-off once G1 to G3 land (ITA-147, ITA-148, ITA-149); minors can follow.

## What passes (measured)

| Rule                                                                | Result                                                                                                                 |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Top bar = glass regular                                             | pass: tint 72 %, blur 20 px, saturate 1.6, radius full, fixed 64 px, inset 8 px (light `255 255 255`, dark `22 31 49`) |
| Avatar menu / nav popover / mobile nav / dialog = glass strong 92 % | pass: tint 0.92, blur 28 px; page content behind is not readable (see menu shots)                                      |
| "Reduce transparency" on one line                                   | pass: vi "Giảm trong suốt" + Tắt/Bật chip on one line at 1280 and 375, en too (mockup wraps it; built is better)       |
| Reduce transparency on                                              | pass: bar and menu become opaque white / card (`rgb(255,255,255)`); text unchanged                                     |
| Contrast                                                            | pass: foreground on regular; muted name and danger "Đăng xuất" only on strong (light `185 28 28`, dark `248 113 113`)  |
| Skip link                                                           | pass: first tab stop, visible, above the bar                                                                           |
| Layout shift                                                        | pass: CLS 0 on all 12 variants; `scroll-padding-top` 88 px                                                             |
| Blurred layers ≤ 3                                                  | pass: shell 1; shell + avatar menu 2; chat page with block dialog 3 (bar, composer, dialog) = at the cap               |
| Esc closes menu and returns focus to the avatar                     | pass                                                                                                                   |
| Touch targets                                                       | pass: bell, messages, avatar, menu 44 × 44; menu rows 44 high                                                          |

## Gaps

| #   | Sev   | Gap                                                                                                                                                                                                                                      | Evidence                                                                | Fix                                                                                    | Task    |
| --- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------- |
| G1  | major | Focus ring not to spec. Spec: 3 px teal, 2 px offset. Built: skip link, logo, bell, messages, textarea use the browser default (1 px `rgb(0,95,204)`, ~2.6:1 on the dark glass); nav, avatar, chips 2 px teal; 375 menu button offset 0. | `focus-skip-*.png`, `focus-3-*.png`, `measurements.json` → `focusOrder` | One shared focus-visible rule, 3 px primary, offset 2 px, on every interactive element | ITA-147 |
| G2  | major | At 375 the Menu button is 3rd in tab order but last visually (`order-last`); focus jumps right, back, right.                                                                                                                             | `measurements.json` vi-375 `focusOrder`; `focus-3-vi-375.png`           | Put the button in DOM order after the account menu                                     | ITA-148 |
| G3  | major | Brand text truncated "Badminto…" at 375 (all locales and themes).                                                                                                                                                                        | `shell-en-375.png`, `shell-vi-375-dark.png`                             | Logo mark + short "Badminton" below lg, full name as aria-label                        | ITA-149 |

## Minor gaps (not filed)

- m1. With Reduce transparency on, `backdrop-filter: blur()` is still computed on the bar and menu (only the tint turns opaque). Spec §2 says no blur: drop the filter in the `data-transparency="reduced"` rule (saves GPU).
- m2. Avatar menu has no identity block (bold name + email) and no "Settings" row as in the mockup; language items sit ungrouped between Bookings and Reduce transparency. Add a divider or a "Language" label.
- m3. Menu sits flush under the bar (top 70 px vs bar bottom 72 px, 2 px overlap); mockup leaves about 10 px. Radius 16 px vs 28 px panel in the direction doc (dialog is 32, correct).
- m4. Bar is 1024 px wide, aligned with the content column (x 128 to 1152); mockup spans the viewport with 16 px inset. Acceptable but different; decide and record.
- m5. IA differs from the mockup: "Compete" group instead of Tournaments + Rankings tabs, Messages is an icon with no count, language switch lives in the menu (mockup: "EN" in the bar). Product choice from earlier tasks; confirm with BA.
- m6. Skip link covers the logo while focused (expected, it is on top); with G3 fixed consider moving it so it does not hide the brand.

## Side by side (mockup left, built right)

| Mockup                                    | Built                                  |
| ----------------------------------------- | -------------------------------------- |
| ![](../mockups/png/shell-vi-web.png)      | ![](A-web-shell/menu-vi-1280.png)      |
| ![](../mockups/png/shell-en-web-dark.png) | ![](A-web-shell/menu-en-1280-dark.png) |
| ![](../mockups/png/shell-vi-mobile.png)   | ![](A-web-shell/menu-vi-375.png)       |

Other captures in `review/A-web-shell/`: `shell-{vi,en}-{1280,375}[-dark|-rt].png` (bar, scrolled 400 px), `menu-*` (avatar menu open), `nav-*` (Compete popover at 1280, mobile nav at 375), `dialog-*` (block dialog), `focus-skip-*`, `focus-3-*`.

## Not covered

Feed content itself (cards are solid by design, not part of this review); mobile tab bar (separate review); real-device Safari backdrop-filter rendering (Chromium only).

---

## Round 2 (ITA-431, 2026-12-01)

Build: `main` at `69f429a`, production build on port 3300, player1, Playwright at 1280 and 375, vi/en, light/dark, plus Reduce transparency (light). Server stopped afterwards. Scripts: `A-web-shell/r2-capture.mjs`, `r2-capture-dialog.mjs` (same as round 1, output to `A-web-shell/round2/`); raw numbers: `A-web-shell/round2/measurements.json`.

### Verdict: **SIGN-OFF (web shell)**, 0 blockers, 0 majors, 4 minors still open

| Screen / part                         | Verdict                  | Evidence                                                                                                                     |
| ------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Top bar 1280 (vi/en, light/dark)      | **Sign-off**             | glass regular 72 %, blur 20, 64 px, CLS about 0 on all 12 variants; brand full name shown (`shell-*-1280*.png`)              |
| Top bar 375 (vi/en, light/dark)       | **Sign-off**             | logo mark only, no truncated text, bell/messages/avatar/Menu 44 px (`shell-en-375.png`)                                      |
| Avatar menu, nav popover, mobile nav  | **Sign-off** with m2, m3 | strong glass, 44 px rows, Esc returns focus to `user-menu` (`menu-*`, `nav-*`)                                               |
| Block dialog                          | **Sign-off**             | strong glass, focus lands on "Hủy bỏ", background inert (`dialog-*`, `measurements.json` in `round2/`)                       |
| Reduce transparency (bar, menu, feed) | **Sign-off**             | bar and menu opaque and `backdrop-filter` is now `none` (blur probe returns no layers), so A m1 is closed (`shell-*-rt.png`) |

### Round 1 gaps

| #   | Status     | Check                                                                                                                                                                                     |
| --- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | **Closed** | Every tab stop in all 10 non-rt variants reports `solid 3px`, offset `2px` (skip link, logo, nav, bell, messages, avatar, Menu, textarea, chips); ring colour teal. ITA-147.              |
| G2  | **Closed** | 375 tab order is logo, Messages, Notifications, Account, Menu, then page content, same as visual order. ITA-148.                                                                          |
| G3  | **Closed** | 375 shows the logo mark and no "Badminto…"; 1280 shows the full name. ITA-149.                                                                                                            |
| m1  | **Closed** | Blur dropped under `data-transparency="reduced"`.                                                                                                                                         |
| m2  | Open       | Menu has a name header ("Player One") but no email and no Settings row; Tiếng Việt / English / Reduce transparency still sit ungrouped between Bookings and Sign out. `menu-vi-1280.png`. |
| m3  | Open       | Menu top 70 px, bar bottom 72 px (2 px overlap, mockup about 10 px gap). `menu-en-375-dark.png`.                                                                                          |
| m4  | Open       | Bar is 1024 px wide aligned to the content column; recorded as acceptable.                                                                                                                |
| m5  | Open       | IA differs from mockup (Compete group, Messages icon). Messages now carries an unread count badge (3 / 2). Product choice, BA to confirm.                                                 |
| m6  | Open       | Skip link still covers the logo while focused (expected, now that the brand is only 32 px at 375 it hides the mark entirely: `focus-skip-en-375.png`).                                    |

### New minors (round 2)

- R2-1. Messages page container spans x 80 to 1200 at 1280 (`messages-en-1280.png`) while the bar and every other screen use x 128 to 1152: the title and list sit left of the bar's logo. Align to the shared column or document the wider two-pane.
- R2-2. Feed seed posts show broken image icons with the alt text ("Post photo / Ảnh trong bài viết") because the seeded URLs 404 (`feed-en-1280-dark.png`). Data issue, not CSS, but the alt text shown at body size looks like a defect on a demo; seed real images or add an `onError` placeholder tile.

All findings: screenshots under `A-web-shell/round2/`.
