# Liquid Glass design review C: web screens (ITA-141)

Reviewer: Liam (Designer). Build: `main` at `f0f6837` plus working tree at 2026-11-30 (ITA-133, ITA-135, ITA-137 landed). Prod build on port 3300 from a private copy of `apps/web` (another run was rebuilding the shared `.next`), player1, Playwright at 1280 and 375, vi and en, light and dark, and "Reduce transparency" on for the feed (1280). Server stopped afterwards. Scripts: `review/C-web-screens/capture.mjs` (feed, notifications, messages, profile, tournaments, courts list, court), `capture2.mjs` (courts map, bookable court, booking with a selected slot); blur probe: `measurements.json`, `measurements2.json`. Captures are in `review/C-web-screens/` (`<screen>-<vi|en>-<1280|375>[-dark].png`, first 1300 / 1500 px of the page).

## Verdict: **NOT YET SIGN-OFF**, 0 blockers, 4 major gaps, 7 minors

The restyle holds up where it matters: every content surface is a solid card with the e1 shadow, glass is limited to the shell bar and the court overlays, the map has no blur behind its panel, status chips and slot states carry an icon plus text (not colour alone), tabs and filter chips are pills, dark mode is coherent, no horizontal overflow at 375 in any of the 76 captures, and Vietnamese strings fit (notification rows wrap to 3 lines at 375 without clipping). What blocks sign-off is the booking screen (overlapping sticky layers, 12 px stateful text, blur over the cap) and two screens that still look like the pre-redesign pages next to their mockups (court hero, feed post actions).

## Verdict per screen

| Screen        | Verdict                  | Notes                                                                                                                                                                                                                                        |
| ------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feed          | **Gaps** (G4, m1, m2)    | Solid cards, pill tabs, composer solid. Post actions tiny. Reduce transparency: bar opaque white, but blur filter still computed (A m1 still open).                                                                                          |
| Notifications | **Sign-off** with m3     | Solid rows, "Mới" chip with text, grouped by day, 3-line vi at 375 OK. Mark-all-read is a full-width grey bar instead of the mockup's outline button.                                                                                        |
| Messages      | **Sign-off** with m4     | Solid list rows, no glass. Single column only (mockup is list + thread split at 1280); unread count and search missing from the list.                                                                                                        |
| Courts        | **Sign-off** with m5     | List: solid cards. Map: panel and controls are solid, only the shell blurs (blur count 1), so "no blur over the map" holds. List and map share one filter block.                                                                             |
| Court         | **Gaps** (G3)            | Hero is an empty grey slab, no price card, hours listed as 7 plain lines.                                                                                                                                                                    |
| Booking       | **Gaps** (G1, G2)        | Slot states are icon + text (pass), selected slot solid teal (pass). Stacked sticky layers, 12 px labels, 5 blurred layers.                                                                                                                  |
| Profile       | **Sign-off** with m6, m7 | This is the edit-profile form (tokens-only look: solid inputs 14 px radius, border visible, teal save). The mockup `profile-*-web` is the public player page (rating chart, last 10 matches), which was not part of this capture, see below. |
| Tournaments   | **Sign-off**             | Segmented track (solid selected pill), status chips with icon + text in 3 colours, solid cards. Mockup's per-card CTA and capacity icon are not built; list shows more metadata. Acceptable.                                                 |

## Gaps

| #   | Sev   | Gap                                                                                                                                                                                                                                                                                                                                  | Evidence                                                                                  | Fix                                                                                                                                                                                                                               | Task                                                                 |
| --- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| G1  | major | Booking: the hold panel (`sticky bottom-24`) and the court "Đặt sân" bar (`sticky bottom-3`) are both on screen and both strong glass, covering about 35 % of the 375 viewport and the slot grid under them. Blurred layers on the court page with a slot selected: shell, back, share, hold panel, bar = **5**, cap is 3 (`02` §3). | `booking-view-vi-375.png`, `booking-view-vi-1280.png`, `measurements2.json` → `booking-*` | Hide the bar while a slot is selected (the hold panel replaces it), or merge both into one bar. Back and Share: solid `card` + border (they sit on an image, not content) so the page stays at 3 blurred layers.                  | proposed: "Liquid Glass gap (web): booking sticky bars"              |
| G2  | major | Booking slot cells and date chips use **12 px** text for state ("Trống", "Đã chọn", "Của bạn", "Đã qua"). The floor for anything stateful is 14 px (`02` §10, `04`). The "Đã qua" check glyph renders as a tiny stray mark. Date strip at 375 clips "Thứ 7" with no scroll cue.                                                      | `booking-panel-en-1280-dark.png`, `booking-view-vi-375.png`, computed `font-size: 12px`   | State label 14 px (cell 64 × 56 min; wrap to 4 per row at 375). Past slots: no icon, text "Đã qua" only, struck through. Fade the strip edge at 375.                                                                              | proposed: "Liquid Glass gap (web): booking slot text 14 px"          |
| G3  | major | Court detail: the hero is an empty grey slab (no image, no court-art fallback) with two white buttons floating on it; no price + "Đặt sân" card (mockup has a side card at 1280); opening hours are 7 plain lines; rating, status and price squeezed into 12 px lines. The page reads as unstyled next to `court-vi-web.png`.        | `court-vi-1280.png` vs `mockups/png/court-vi-web.png`, `court-vi-375.png`                 | Fallback hero = the court-line gradient from the mockup when there is no photo. Two-column at lg: info left, sticky solid price card right (price, "Đặt sân", "Viết đánh giá"). Hours: today's row plus "Xem cả tuần" disclosure. | proposed: "Liquid Glass gap (web): court detail hero and price card" |
| G4  | major | Feed post actions ("Thích", counts, "Báo cáo") are small text links about 12 px high and ~20 px tall, not buttons: under the 44 px touch target and the 14 px floor. Mockup has two full-width pill buttons (Thích / Bình luận) with icons.                                                                                          | `feed-vi-1280.png`, `feed-en-375-dark.png` vs `mockups/png/feed-vi-web.png`               | Action row = two solid secondary pill buttons, min height 44, icon + label; counts in 14 px text on the same row; "Báo cáo" moves to a "⋯" menu.                                                                                  | proposed: "Liquid Glass gap (web): feed post actions"                |

## Minor gaps (not filed)

- m1. Feed composer is a textarea with a separate "Thêm ảnh" row; mockup is avatar + single-line input + "Đăng". Fine functionally.
- m2. Feed has no right column (upcoming sessions card) at 1280; the column is full width (about 990 px), long text lines. Cap the post column at about 720 px.
- m3. Notifications: "Đánh dấu đã đọc" is a full-width grey bar; use the outline button with check icon at the right of the title.
- m4. Messages: 1280 shows list only; mockup shows list + thread split. Unread count chip missing in the list.
- m5. Courts list cards have no thumbnail; titles are teal links (mockup: dark title, thumbnail left). Map panel filters stack as four full-width controls, taller than the results.
- m6. Edit profile: native blue checkbox (use a teal `accent-color`), help text is 12 px.
- m7. Tournaments filter selects are native and mixed "Tình/Thành phố: Tất cả" label style; dates are ISO `2026-12-10 → 2026-12-11` (mockup: "13–14/12"). Localise.
- Carried over from A: `backdrop-filter` still computed with Reduce transparency on (feed-*-1280-rt measurements); brand name "Badminton Social Network" vs mockup "Badminton" at 1280.

## Rules checked

| Rule                       | Result                                                                                             |
| -------------------------- | -------------------------------------------------------------------------------------------------- |
| Cards solid                | pass on all 8 screens (no `backdrop-filter` on any card; only `glass-regular` bar on list screens) |
| No blur over the map       | pass: map view blur count = 1 (shell only)                                                         |
| Blur cap 3                 | **fail** on booking with slot selected (5), see G1; court without booking bar: 3                   |
| Icon + text for state      | pass: status chips (tournaments, notifications "Mới"), slots ("✓ Trống")                           |
| Text size floor 14 px      | **fail** G2, G4; metadata lines at 12 px on court/tournament are timestamps and counts, acceptable |
| Vietnamese length          | pass: no clipping or overflow at 375 (notification rows wrap, tab labels wrap)                     |
| Tokens-only look on forms  | pass: solid inputs, 14 px radius, visible border; native checkbox m6                               |
| Reduce transparency (feed) | partial: bar opaque, blur still computed                                                           |
| Dark mode                  | pass: cards `22 31 49`, teal `45 212 191`, text legible; bell pill and badge readable              |

## Side by side (mockup left, built right)

| Mockup                                       | Built                                          |
| -------------------------------------------- | ---------------------------------------------- |
| ![](../mockups/png/feed-vi-web.png)          | ![](C-web-screens/feed-vi-1280.png)            |
| ![](../mockups/png/notifications-vi-web.png) | ![](C-web-screens/notifications-vi-1280.png)   |
| ![](../mockups/png/messages-vi-web.png)      | ![](C-web-screens/messages-vi-1280.png)        |
| ![](../mockups/png/courts-vi-web.png)        | ![](C-web-screens/courts-map-vi-1280.png)      |
| ![](../mockups/png/court-vi-web.png)         | ![](C-web-screens/court-vi-1280.png)           |
| ![](../mockups/png/booking-vi-web.png)       | ![](C-web-screens/booking-view-vi-1280.png)    |
| ![](../mockups/png/profile-vi-web.png)       | ![](C-web-screens/profile-vi-1280.png)         |
| ![](../mockups/png/tournaments-vi-web.png)   | ![](C-web-screens/tournaments-vi-1280.png)     |
| ![](../mockups/png/feed-en-web-dark.png)     | ![](C-web-screens/feed-en-1280-dark.png)       |
| ![](../mockups/png/courts-en-web-dark.png)   | ![](C-web-screens/courts-map-en-1280-dark.png) |

375 px: `C-web-screens/*-375*.png` for every screen (mockups are 1280 only for web). Other captures: `court-bookable-*`, `booking-panel-*`, `feed-*-1280-rt.png`.

## Not covered

Public player profile (`/players/[id]`, the screen `profile-*-web.png` actually depicts); court marker card on the map (no court selected in the capture); booking after hold (payment method, QR); owner and admin screens (ITA-123 sweep); Safari rendering of `backdrop-filter`.
