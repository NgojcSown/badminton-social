# Liquid Glass design review D: mobile screens (ITA-142)

Reviewer: Liam (Designer). Date: 2026-11-30. Basis: the board captures of ITA-183 (`docs/qa/evidence/liquid-glass/mobile-screens/`, index `ITA-183-captures.md`): iPhone 17 / iOS 26 / Expo Go, a build that includes ITA-134, 136, 138, 1206×2622, vi/en × light/dark, plus rt and DTmax cases. Mockups: `mockups/png/*-mobile*.png`; rules `02` and `04`. The Detail checklist from the owner (inner spacing, alignment, clipping, states, dark mode, consistency) was applied to every capture. Image links below are relative to the capture folder; the first-pass side-by-sides from the shell captures are at the end.

Not captured, so not reviewed: Android, and rt/DTmax for screens other than those in the index (feed rt, court rt and DTmax, booking DTmax, tournaments DTmax). Hover and focus do not apply on touch.

## Verdict: **NOT YET SIGN-OFF**. 0 blockers, 6 major gaps (3 carried, 3 new), 20 minors

| Screen                     | Verdict                      | Notes                                                                                                                                                                   |
| -------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feed                       | **Gaps** (G1, G2)            | Canvas wash is now tinted and cards are solid, FAB and pill tabs good. Post actions still text links, header still flat, composer still multi-line.                     |
| Notifications              | **Sign-off** with n1, n2     | G3 is fixed: "New" chip, bold unread titles, "Mark all as read", vi dark and en dark both clean.                                                                        |
| Messages                   | **Sign-off** with m1, m2, m6 | Solid rows, unread badge/preview as before.                                                                                                                             |
| Courts (list and map)      | **Gaps** (G4)                | Filter card still takes about 55 % of the screen; the map is a bright light basemap in dark mode.                                                                       |
| Court detail               | **Gaps** (G5, G7)            | Sticky Book bar, solid cards and slot states (icon + text) are good. Dark hero is a flat mint block with white status text; DTmax clips back/share, Call and the price. |
| Booking                    | **Gaps** (G5, G7)            | Slot states, selected slot, hold panel, payment radios are clear and meet 44 pt. DTmax breaks the date row; status bar collides with content on scroll.                 |
| Profile (edit)             | **Sign-off** with m3 to m5   | Language buttons now on brand teal (m4 fixed).                                                                                                                          |
| Player profile             | **Sign-off** with p1         | Rating card, chips with icon + text, dark contrast pass.                                                                                                                |
| Tournaments (list, detail) | **Gaps** (G6)                | Chips and cards are tidy at default size; DTmax makes the filter rows fill the whole screen. Detail is an unstyled text list.                                           |

What passes: content surfaces solid and glass limited to header, tab bar and the court sticky bar; reduce transparency (court rt) renders identically and legibly; status chips carry icon + text (tournament "i In progress", win/loss); slot grid states carry icon + text (✓ Free, ★ Yours, – Past); dark theme keeps contrast on text and chips (no white leftovers on any dark capture); vi strings fit at default size.

## Status of G1 to G4 (from the first pass)

| #                                           | Result                                                                                                                                                                                                                                                                                                             | Evidence                                                                                                                                                                                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1 feed post actions (ITA-174)              | **Confirmed, still open.** ITA-173 changed the web `PostCard` only; the mobile `components/feed/PostCard.tsx` still has the inline text row "Like / 0 likes / 0 comments / Edit / Delete" (about 22 pt).                                                                                                           | [`feed-en-light`](../../../../qa/evidence/liquid-glass/mobile-screens/feed-en-light.png), [`feed-vi-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/feed-vi-dark.png)                                     |
| G2 glass header, canvas, composer (ITA-175) | **Partly fixed, keep open.** Canvas is now the soft wash (fixed by ITA-134). Header is still a flat bar without the large bottom radius or shadow, and the composer is still a multi-line box with an Add photos row and a 0/2000 counter. Tabs are "Following / Near me", the mockup has All / Following / Clubs. | [`feed-en-dark-rt`](../../../../qa/evidence/liquid-glass/mobile-screens/feed-en-dark-rt.png), [`messages-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/messages-en-dark.png)                         |
| G3 notifications unread (ITA-176)           | **Fixed, drop.** "New" chip, bold unread title and "Mark all as read" are present in vi/en, light/dark.                                                                                                                                                                                                            | [`notifications-en-light`](../../../../qa/evidence/liquid-glass/mobile-screens/notifications-en-light.png), [`notifications-vi-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/notifications-vi-dark.png) |
| G4 courts filters (ITA-177)                 | **Confirmed, still open.** Search, two selects, three price chips (three rows), Open now, List/Map and "Suggest a court" still push the first result to the bottom third.                                                                                                                                          | [`courts-list-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/courts-list-en-dark.png), [`courts-map-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/courts-map-vi-light.png)           |

## New gaps

| #   | Sev   | Gap                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Screenshot                                                                                                                                                                                                                                                                                                       | Fix                                                                                                                                                                                                                                                                                                                                                                        | Task    |
| --- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| G5  | major | **Court detail and booking break at the largest text size.** Hero is a fixed `h-56` (`apps/mobile/app/court/[id].tsx:137`) so the back and share circles are cut off at the top and the glyphs are clipped; "Call" is cut by the sticky bar; the sticky bar shows only the end of the price ("T…") and the Book button overlaps it. In booking the date title wraps to three lines, the "›" next-day chevron leaves the screen, and "Show full week" is clipped to "S". | [`court-en-dark-DTmax`](../../../../qa/evidence/liquid-glass/mobile-screens/court-en-dark-DTmax.png), [`booking-en-dark-DTmax`](../../../../qa/evidence/liquid-glass/mobile-screens/booking-en-dark-DTmax.png)                                                                                                   | Hero `min-h-56` with safe-area top padding; sticky bar as a column (price above the button) when `fontScale` > 1.5, and add its measured height as bottom padding to the scroll view; date picker: arrows fixed 44 pt on both sides, title `flex-1` with `numberOfLines={2}` and `adjustsFontSizeToFit`; "Show full week" drops under the hours line when it does not fit. | ITA-198 |
| G6  | major | **Tournaments filters at the largest text fill the screen.** Two stacked wrapping rows of pills ("All / Mine / My matches", then "Any / Registration open / In progress / Finished") grow to 100 % of the viewport, "Registration open" becomes a 3-line pill, and the list is not visible. At default size the two rows both show a selected pill ("All", "Any" / "Tất cả" twice in vi) with no label saying which row is which.                                       | [`tournaments-en-dark-DTmax`](../../../../qa/evidence/liquid-glass/mobile-screens/tournaments-en-dark-DTmax.png), [`tournaments-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/tournaments-vi-light.png)                                                                                         | One segmented row for scope (All / Mine / My matches) and a horizontally scrolling chip row for status, each with a visible label or section title; chips `numberOfLines={1}`; the filters sit in a collapsible header so the list gets first view at large text. Chip component: `apps/mobile/app/tournaments.tsx:22`, rows `:93`.                                        | ITA-199 |
| G7  | major | **Court and booking: status bar and hero contrast.** (a) Dark hero is a flat bright mint (`bg-primary`, `app/court/[id].tsx:137`) and the white status bar text on it is about 1.6:1; it also has no court photo or court-line artwork as in the mockup. (b) When the page scrolls the hero leaves and the clock, signal and battery draw over the slot grid with no scrim ("06:00 1:52 70k").                                                                          | [`court-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/court-en-dark.png), [`booking-hold-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/booking-hold-vi-light.png), [`booking-summary-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/booking-summary-en-dark.png) | Hero uses the dark-surface gradient from tokens in dark mode (mockup `court-en-mobile-dark.png`) with a photo or court-line placeholder and a top scrim; add a glass header that fades in under the status bar when the hero has scrolled off.                                                                                                                             | ITA-200 |

## Minor findings (not filed), by screen

Court detail and booking

- c1. Hierarchy inverted: the court name is about 15 pt bold while the address under it is 17 pt grey, and the section labels ("Opening hours", "Book a court") are smaller than their values ("Today 06:00-22:00"). Name should be `text-title`. [`court-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/court-vi-light.png), `app/court/[id].tsx:177`.
- c2. Hero back and share are the text glyphs "‹" and "↗" (`app/court/[id].tsx:155`, `:170`), about 10 pt inside a 44 pt circle; they look lost, and differ from the real chevron icon on every other screen's header. Use the icon component, 20 to 24 pt. The mockup also has a heart (favourite) beside share. [`court-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/court-vi-light.png)
- c3. Radios are the text glyphs "◉ ○" and the date arrows "‹ ›" (`BookingSection.tsx:292`, `:305`, `:434`, `:458`); they are small and their hit area cannot be confirmed from the capture. Use icon components. The review stars (`app/court/[id].tsx:300`) are about 20 pt glyphs, below 44 pt as touch targets; use 32 to 44 pt star buttons. [`booking-hold-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/booking-hold-vi-light.png)
- c4. Slot rows scroll horizontally and the fifth slot is cut mid-text ("10", "7(", "✓ T"); add a trailing fade or snap so a half chip does not read as clipped text. [`booking-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/booking-vi-light.png)
- c5. Legend dots "Booked" and "Blocked" are near-invisible on dark (grey on dark navy, about 1.3:1), and about 12 pt. Use the same icon + text as the slot chips. [`court-reviews-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/court-reviews-en-dark.png)
- c6. Currency format differs on one screen: sticky bar "70.000 VND" (`app/court/[id].tsx:415`) against "Tổng: 70.000 đ" in the hold panel and "70k" in the slots; the mockup uses "70,000 đ" with a "From" label. Also the sticky bar price does not change when a slot is selected, and the sticky "Đặt sân" button sits above a second primary "Giữ chỗ 10 phút" button in the panel (two primary actions). [`booking-summary-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/booking-summary-vi-light.png)
- c7. Gap between the Call / Zalo buttons and the "Opening hours" heading is about 10 pt, tighter than the rest (16 pt); the hero shows no "Open now" chip or star rating as in the mockup ("No reviews yet" as plain text, "3 courts · Open" at 12 pt). [`court-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/court-en-dark.png)
- c8. Empty review state is left-aligned plain text in grey under a form; no illustration or centering as the empty state spec (`02` §9). [`court-reviews-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/court-reviews-vi-light.png)

Courts

- k1. Dark map uses the bright light basemap (white-ish tiles inside a navy card), which is the loudest element of the screen; use a dark tile style or dim it. [`courts-map-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/courts-map-en-dark.png)
- k2. The "Open now" switch in dark is a white knob on a grey track with no teal ON state visible in the capture (it is off), and the track is low contrast (about 2:1 against the card). [`courts-list-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/courts-list-en-dark.png)
- k3. In the list capture the tab bar hides the third result mid-row (expected for a floating bar), but there is no bottom content inset, so the last row cannot clear the bar when scrolled to the end; confirm in a bottom-of-list capture.

Notifications, messages, feed, profile

- n1. Notification titles are cut with "…" while the full text would fit on two lines ("Demo · Sân…", "17960064057…"); allow two lines for the body. [`notifications-vi-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/notifications-vi-dark.png), [`notifications-en-light`](../../../../qa/evidence/liquid-glass/mobile-screens/notifications-en-light.png)
- n2. "Mark all as read" is a full-width grey bar; the mockup has a compact outline button with a check icon in the header, and the avatars for system events show a bare "U" (no icon). [`notifications-en-light`](../../../../qa/evidence/liquid-glass/mobile-screens/notifications-en-light.png)
- m1, m2 (messages: no search field, no tinted unread row) carry over.
- m3 (Profile, destructive row styled like the rest) not visible in the new edit-form captures; not re-checked.
- m5 still open: in dark the header avatar is a bare "PT" with no circle (light has one), on feed, messages and courts. [`feed-vi-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/feed-vi-dark.png)
- m6. The tab bar is tight at the right: "Messages" and "Tin nhắn" nearly touch the capsule edge in en and vi on the feed. [`feed-en-light`](../../../../qa/evidence/liquid-glass/mobile-screens/feed-en-light.png)
- p1. Player profile: the "..." menu button has no visible container and sits close to Message; the Rating card heading and chart bars are fine. [`player-en-light`](../../../../qa/evidence/liquid-glass/mobile-screens/player-en-light.png)
- Profile edit: the District chip row is a horizontal scroll cut at the screen edge ("Ba Vi District (Han"); fine as a scroll cue but it is the only chip group that does not wrap like Play style and Handedness. [`profile-en-light`](../../../../qa/evidence/liquid-glass/mobile-screens/profile-en-light.png)

Tournaments

- t1. Detail is an unstyled numbered text list: no cards, no sections, rank is plain "1." text, and the name above the chip is 14 pt while the section headings are 22 pt (inverted); the nav title says "Giải đấu" instead of the tournament name. The mockup uses cards with a status chip and Register / View rankings buttons. [`tournament-detail-vi-light`](../../../../qa/evidence/liquid-glass/mobile-screens/tournament-detail-vi-light.png), [`tournament-detail-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/tournament-detail-en-dark.png)
- t2. Tournament names in the list are teal link text; the "In progress" chip in dark uses a blue outline that is lighter than the other chips; no Register button on cards. [`tournaments-en-dark`](../../../../qa/evidence/liquid-glass/mobile-screens/tournaments-en-dark.png)

Carried: the simulator renders blur + tint, less refractive than the mockups (known, ITA-132). The review was done on iOS only.

## Tasks filed for CTO

- G1: ITA-174, G2: ITA-175, G4: ITA-177 (unchanged, still valid).
- G3: ITA-176 is fixed in code; can be closed.
- G5: ITA-198, G6: ITA-199, G7: ITA-200 (backlog, assigned to CTO).

## Sign-off condition

Mobile sign-off needs G1, G2, G4, G5, G6, G7 closed and the screens re-captured in vi/en light/dark plus DTmax for court, booking and tournaments. Minors c1 to c8, k1 to k3, n1, n2, t1, t2 can ship with a ticket each.

## Side by side (built left, mockup right)

| Built                                                         | Mockup                                                                       |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| ![feed](D-mobile-screens/feed-en-light.png)                   | ![feed mockup](D-mobile-screens/mockup-feed-en-mobile.png)                   |
| ![notifications](D-mobile-screens/notifications-en-light.png) | ![notifications mockup](D-mobile-screens/mockup-notifications-en-mobile.png) |
| ![messages](D-mobile-screens/messages-en-light.png)           | ![messages mockup](D-mobile-screens/mockup-messages-en-mobile.png)           |
| ![courts](D-mobile-screens/courts-en-light.png)               | ![courts mockup](D-mobile-screens/mockup-courts-en-mobile.png)               |
| ![profile](D-mobile-screens/profile-en-light.png)             | ![profile mockup](D-mobile-screens/mockup-profile-en-mobile.png)             |

Also: `D-mobile-screens/feed-en-dark.png`, `D-mobile-screens/courts-vi-dark-DTmax.png` (G4, largest text).

## Round 2 (ITA-206, 2026-12-01)

Reviewed the captures in `docs/qa/evidence/liquid-glass/mobile-gaps/` (ITA-174, 177, 184, 185, 198, 199, 200) at 1206x2622 against rules `02`/`04` and the owner's detail checklist. Code of ITA-205 was merged without any capture, so its items are **not signed off**.

### Gap status

| Gap                                      | Result                                                                                                                                                                                                                     | Evidence                                        |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Review B G1 / D G1 (glass header sheet)  | **Fixed** (blur sheet, avatar ring now visible in dark, so m5 is closed). One detail left: R2-1.                                                                                                                           | `ITA-184/feed-en-light.png`, `feed-en-dark.png` |
| Review B G2 (tab labels at largest text) | **Fixed in courts DTmax** (labels stay on one line, pill intact). One detail left: R2-2. The vi capture `ITA-185/tabbar-vi-DTmax.png` is **not a valid DTmax capture** (only the composer placeholder is large; see R2-3). | `ITA-177/courts-list-en-dark-DTmax.png`         |
| G2 (ITA-175)                             | Not re-checked, no capture in this set (see "Missing captures").                                                                                                                                                           | none                                            |
| G4 (courts DTmax)                        | **Fixed**: filters collapse to scroll chips, list card scales, last row clears the bar (k3 closed, `ITA-177/courts-list-bottom-vi-light.png`). Dark map is now dimmed (k1 closed). Details: R2-4, R2-5.                    | `ITA-177/*`                                     |
| G5 (court/booking DTmax)                 | **Mostly fixed**: icon chevrons, sticky bar stacks price over button, one primary action. Open: R2-6, R2-7.                                                                                                                | `ITA-198/*`                                     |
| G6 (tournaments)                         | **Fixed**: cards, ranked circles, name as title, View rankings (t1 closed in vi dark). Open: R2-8, R2-9. DTmax detail missing.                                                                                             | `ITA-199/*`                                     |
| G7 (court hero/status bar)               | **Fixed in en dark** (court-line hero, chips, glass header on scroll, readable status bar). Open: R2-10, R2-11.                                                                                                            | `ITA-200/court-en-dark*.png`                    |

### Remaining findings (all minor unless stated; none is a blocker)

- R2-1 (minor). Dark header sheet: light grey slivers show at the bottom-left and bottom-right corners and past the right edge under the sheet (the sheet radius reveals a light layer, not the dark canvas). `ITA-184/feed-en-dark.png`, `ITA-177/courts-map-en-dark.png`. Give the screen root the canvas colour (or clip the sheet) so no light layer sits behind it.
- R2-2 (minor). Tab bar right padding: "Messages" / "Tin nhắn" end about 8 pt from the capsule edge (en default, en/vi DTmax) and the Courts pill is about 10 pt from "Messages" at DTmax. m6 still open. `ITA-185/tabbar-en-default.png`, `ITA-177/courts-list-en-dark-DTmax.png`. Add 8 to 12 pt inner padding on the capsule or share the width evenly.
- R2-3 (minor, evidence). `ITA-185/tabbar-vi-DTmax.png` is at default size; recapture with the content-size accessibility override on.
- R2-4 (minor). "Any price" chip is cut by the trailing fade even at default size and its text ends in the fade ("Any price" to "Any p"). `ITA-177/courts-map-en-dark.png`. Fade only when the row can still scroll, or start the fade after the label.
- R2-5 (minor). DTmax card title leading is about 1.5x (4 lines for one court name); tighten line height for title and address at accessibility sizes. `ITA-177/courts-list-en-dark-DTmax.png`.
- R2-6 (minor). Disabled "Đặt sân" in the sticky bar is a flat grey slab with no label of why it is disabled; add "select a slot" helper text. `ITA-198/booking-selected-vi-dark-DTmax.png`.
- R2-7 (minor). Slot chips at DTmax are clipped mid-text on the right by the fade ("07:0", "100.0", "Đã c"); acceptable as scroll cue, but snap the first partially visible chip or show one full chip plus a peek smaller than 24 pt. Same capture.
- R2-8 (minor). Tournaments DTmax: the Filters disclosure uses a text triangle, much heavier than the chevron icons on every other control; use the icon chevron with 16 pt right padding. `ITA-199/tournaments-en-dark-DTmax.png`.
- R2-9 (minor). "In progress" status chip: the blue outline and "i" glyph differ from the teal chips elsewhere (t2 half open). `ITA-199/tournament-vi-dark.png`.
- R2-10 (major for the DTmax screen, minor otherwise). Court hero at DTmax (vi, light): the hero is a flat teal block with no court lines and **no rating/open chips**, so the hero looks empty and differs from en dark. `ITA-198/court-vi-light-DTmax.png`. Show the chips below the title at large sizes and draw the court lines in light mode.
- R2-11 (minor). Court en dark: empty reviews row stars start at x=95 (44 pt hit area) while all text starts at x=38 (misaligned by about 18 pt); big gap (about 40 pt) under "Today 05:00-23:00" before the "does not take online bookings" line; hero banding at the top (two flat stripes at y=243 and y=297). `ITA-200/court-en-dark.png`.

### Verdict per screen

| Screen                                                                          | Verdict                                                                                                        |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Feed, shell, header sheet (B G1, D G1)                                          | **Sign-off** once R2-1 is fixed (minor, ticket)                                                                |
| Tab bar (B G2)                                                                  | **Sign-off for en/vi default; DTmax pending recapture (R2-3)**, R2-2 as ticket                                 |
| Courts list/map (G4)                                                            | **Sign-off** (R2-4, R2-5 as tickets). vi light/dark and en light captures were only spot-checked (see missing) |
| Court detail (G7)                                                               | **Not yet**: R2-10 (DTmax hero)                                                                                |
| Booking (G5)                                                                    | **Sign-off** with R2-6, R2-7 as tickets; hold-panel online flow still pending board check (ITA-198 README)     |
| Tournaments list/detail (G6)                                                    | **Sign-off** for default; DTmax detail missing                                                                 |
| Notifications, Messages, Player, Profile (ITA-205: n1, n2, m1-m3, p1, District) | **Not signed**: no captures                                                                                    |

### Missing captures (board, simulator)

1. Notifications: en and vi, light and dark, with at least one system notification and the "Mark all as read" button visible (n1, n2).
2. Messages: en and vi, light and dark, with one unread conversation (search field, tinted row; m1, m2).
3. Player profile (any other player): en light and dark (menu button container, p1).
4. Profile: top and bottom of the screen, en light and dark, showing the "Delete account" row (m3) and the District chips wrapping.
5. Tournament detail at largest text, en and vi, dark and light.
6. Tab bar vi at largest text (R2-3).
7. Court detail vi dark and en light, scrolled and default (ITA-200 only has en).

Review B shell items (ITA-140): header sheet and tab labels are confirmed above; ITA-140 can close after R2-3 and the missing captures.

### Round 2 addendum: ITA-205 captures (2026-12-01)

Four captures arrived in `docs/qa/evidence/liquid-glass/mobile-gaps/ITA-205/` (en only: notifications light/dark, messages light, messages search).

- **Closed:** n2 (compact outline "Mark all as read" with check icon, same in dark; bell icon for system events), m1 (search field with icon, filters by name).
- R2-12 (minor). Notifications: the title and body run together as "Your payment was refunded · Demo ..." and the separator "·" is left dangling at the end of the line; the "club · E2E club 17960064057…" body is still cut with "…" next to the New chip (n1 half open). Put title and body on separate lines and let the body take two lines. `ITA-205/notifications-en-light.png`.
- R2-13 (minor). Unread notification rows have the same fill as read rows (only the blue "New" chip differs) and the chip is blue while every other status chip is teal. `ITA-205/notifications-en-dark.png`.
- R2-14 (minor). Notifications light: the back button circle is white on a near-white header and almost invisible; give it the same ring as dark. `ITA-205/notifications-en-light.png`.
- R2-15 (minor). Messages: when a conversation has no preview line the name sits on the top line, about 18 pt above the avatar centre and the time on the right (misaligned). Centre the name vertically in the row. `ITA-205/messages-en-light.png`.
- R2-16 (minor). Messages search border is darker and thicker than the card borders below it; use `border` token like the cards. Same capture.

**Still missing for ITA-205 (board):** notifications and messages in vi (light and dark); messages in dark; a conversation with an unread message (m2 tint is not visible in any capture); player profile; profile with the Delete account row and wrapped District chips (m3, District).

Verdict change: Notifications (en) and Messages (en light) **sign-off with R2-12 to R2-16 as tickets**; vi/dark and the other ITA-205 screens still not signed.

### Round 2 addendum 2: ITA-307 captures (2026-12-01)

Reviewed the full ITA-205 set in `docs/qa/evidence/liquid-glass/mobile-gaps/ITA-205/` (en and vi, light and dark; its `README.md` lists coverage).

- **Closed:** n1 in vi (titles wrap to two lines, nothing cut; `notifications-vi-dark.png`), m2 (unread row has teal border, tint and a count badge, and the tab icon carries a badge; `messages-unread-en-light.png`, `messages-unread-vi-dark.png`), m3 (outlined red "Delete account", then a confirm alert; `profile-menu-en-dark.png`), p1 (44 pt bordered "..." button; `player-menu-button-en-light.png`), District row (chips wrap; `profile-districts-vi-dark.png`).
- R2-17 (minor). The "..." glyph in the player and profile buttons is about 8 pt wide inside a 44 pt circle, so it looks lost (same as c2); use a 20 to 24 pt ellipsis icon. `player-menu-button-en-light.png`, `profile-menu-en-dark.png`.
- R2-18 (minor). District picker lists about 50 chips in one flat run, with ragged right edges and uneven gaps (a lone "Nam Từ Liêm" row); group by province with a search field or a collapsed section. `profile-districts-vi-dark.png`.
- R2-19 (minor). The privacy option "Chỉ thành viên: phải đăng nhập mới xem được" wraps to two lines inside its chip (board note, no capture): move the explanation to a helper line under the chip row.
- R2-12 and R2-13 stand: the vi dark notification rows still have no unread tint and the blue "Mới" chip is off-palette.

Updated verdicts: Notifications (en/vi, light/dark), Messages (en/vi), Player profile and Profile (menu, districts) are **sign-off with tickets** (R2-12 to R2-19). ITA-205 is closed on the design side.

Still missing before the final sign-off: (1) tournament detail at largest text (en and vi), (2) tab bar in vi at largest text (R2-3), (3) court detail in vi dark and en light at default size, (4) an ITA-175 (G2) capture.

### Round 2 final: board captures (2026-12-01)

Reviewed `docs/qa/evidence/liquid-glass/mobile-gaps/round2-board/` (tournament detail DTmax en/vi light/dark, vi tab bar DTmax, court vi dark and en light, ITA-175 feed composer).

**Closed**

- Review B G2 (tab labels at largest text): vi light and dark DTmax keep one line per label, the pill and capsule are intact (`tabbar-vi-dark-DTmax.png`). R2-3 closed.
- G2 / ITA-175 feed composer: avatar, pill input and Post button in one row, segmented Following / Near me, post actions as 44 pt Like and Comment pills with a "..." menu (`feed-ita175-en-light.png`).
- G7 at default size: court-line hero in light and dark, readable status bar, rating/open chips (`court-en-light.png`, `court-vi-dark.png`). Slot chips and sticky bar match en dark.
- G6 at DTmax: the nav title is the tournament name and the cards wrap instead of clipping (`tournament-vi-light-DTmax.png`).

**New findings**

- R2-20 (major at largest text). Feed post meta line overflows the card: "54 phút trước · đã" runs past the card edge and is cut by the screen edge, "chỉnh sửa" wraps below (vi dark); en light "53m ago · edited" touches the card border. `feed-ita175-*-DTmax`, `tabbar-vi-dark-DTmax.png`. Let the meta line wrap inside the text column (`flex-1 min-w-0`, `flexShrink: 1`). Proposed task filed.
- R2-21 (minor). At DTmax the composer avatar floats alone at the left of the Post row (not centred with the button), and the bell badge "9+" covers the bell icon. `feed-ita175-en-light-DTmax.png`.
- R2-22 (minor). Feed post at default size has a 400 pt blank area under the text where media should be (no placeholder or skeleton while images load). `feed-ita175-en-light.png`.
- R2-23 (minor). The Comment pill uses a coloured emoji-style bubble while Like uses the outline heart icon; use the same icon set. Same capture.
- R2-24 (minor). Court sections: "Opening hours" is a larger heading than "Book a court" / "Đặt sân" (about 22 pt against 17 pt), and the gap above the booking heading is about 56 pt against 16 pt elsewhere. `court-en-light.png`.
- R2-25 (minor). Tournament status chip: the "i" icon touches the label with no gap and the chip is blue (R2-9). `tournament-vi-light-DTmax.png`.
- R2-26 (minor). Tab bar at DTmax: "Bạn chơi" and "Câu lạc bộ" labels are about 6 pt apart (R2-2 family).

**Verdict per screen (final)**

| Screen                                                  | Verdict                                                                           |
| ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Shell: header sheet, tab bar (review B G1, G2; ITA-140) | **Sign-off** (R2-1, R2-2, R2-26 as tickets)                                       |
| Feed (G1 / ITA-174, G2 / ITA-175)                       | **Sign-off at default size**; R2-20 major at DTmax (task), R2-21 to R2-23 tickets |
| Courts list and map (G4)                                | **Sign-off** (R2-4, R2-5)                                                         |
| Court detail (G7)                                       | **Sign-off at default size; at DTmax not yet** (R2-10, ITA-389)                   |
| Booking (G5)                                            | **Sign-off** (R2-6, R2-7)                                                         |
| Tournaments (G6)                                        | **Sign-off** (R2-8, R2-9, R2-25)                                                  |
| Notifications, Messages, Player, Profile (ITA-205)      | **Sign-off** with tickets R2-12 to R2-19                                          |

**Mobile sign-off:** conditional. Everything is closed except two largest-text items: **R2-10 (ITA-389)** and **R2-20**. Both are filed for CTO; the screens are signed off for default size now and for largest text when they are fixed and re-captured.

## Round 3 (ITA-406, 2026-12-01)

Reviewed `mobile-gaps/ITA-389/` (en light/dark, default and DTmax) and `mobile-gaps/R2-details/` (30 captures, mostly en; vi dark for tab bar, notifications, messages, tournaments, courts). **`mobile-gaps/ITA-402/` does not exist**: commit b4d95fc (feed meta line, composer avatar, Comment icon, media placeholder) has no capture, so R2-20 and R2-21 to R2-23 cannot be signed off. No vi light captures were provided for any item (README says pending board check).

### Closed (seen in a capture)

- R2-10 (hero part): court lines draw at DTmax in light and dark, no flat bands (R2-11 banding closed), status bar readable (`ITA-389/court-en-*-DTmax.png`). The chips-in-sheet part is **not visible** in any capture (see R3-1).
- R2-11 stars/hours alignment and R2-24 heading sizes: headings "Opening hours", "Photos", "Reviews" now match, stars start at the text edge (`ITA-389/court-en-light.png`).
- R2-1 (dark canvas behind header sheet, no slivers), R2-2/R2-26 (tab capsule padding, labels one line; `R2-details/tabbar-vi-dark-DTmax.png`), R2-4 (price chip fade), R2-6 (helper text under disabled button), R2-8, R2-9/R2-25 (success-tone chip with gap), R2-12/R2-13 (title, body, time on separate lines; unread tint and green chip in vi dark), R2-14, R2-16, R2-17, R2-18 (search plus province groups), R2-19.
- R2-5 and R2-7 are partly closed: see R3-4.

### Remaining findings

- R3-1 (**major at largest text**, proposed task for CTO). Court detail DTmax (`ITA-389/court-en-light-DTmax.png`, `-dark-DTmax.png`): the court title is scaled uncapped (about 3x) with about 1.4x leading, so "Nhà Thi Đấu Cầu Lông Tân Tiến Hoàn Kiếm 1" takes 5+ lines and fills the whole first screen; the address, the chips moved into the sheet, Call/Zalo and the hours are all below the fold, and the capture shows none of them. Cap the title at about 1.6x (like the cards) or use a smaller title step at fontScale >= 1.6, and recapture with the page scrolled one screen so the chips are visible.
- R3-2 (minor). Court DTmax dark: the back and share circles sit on top of the court lines (line passes under the buttons), light mode has a header bar instead; make both modes the same (`ITA-389/court-en-dark-DTmax.png`).
- R3-3 (minor). DTmax feed header: bell badge "9+" still covers the bell icon, title "Tìm bạn chơi" is not centred between the leading edge and the bell (`R2-details/tabbar-vi-dark-DTmax.png`). Same as R2-21 second half.
- R3-4 (minor). Booking slots DTmax: the first chip is flush and whole, but the peeking chip still shows "08:00 / 70.000 / Free" cut at the right edge (about 40 pt of chip visible), so the clip is still read as an error; README admits it. Peek less than 24 pt or hide the fade (`booking-slots-snapped-en-light-DTmax.png`).
- R3-5 (minor). DTmax pill with two lines ("Lịch rảnh của tôi") has its first letter touching the curved left edge: inner padding does not grow with the radius. Use `rounded-2xl` (or px >= radius/2) once text wraps (`tabbar-vi-dark-DTmax.png`).
- R3-6 (minor). DTmax tab bar: "Câu lạc bộ" label is a smaller font and sits lower than the other four (autoshrink); use the same size for all labels, or abbreviate (`tabbar-vi-dark-DTmax.png`).
- R3-7 (minor). Dark stack back button shows a double ring (outer ring offset from the circle at the top), see notifications and profile (`notifications-vi-dark.png`, `profile-districts-en-dark.png`). Draw one ring.
- R3-8 (minor). Profile district search field has no placeholder or search icon (label above only) (`profile-districts-en-dark.png`).
- R3-9 (minor, evidence). Not captured: R2-15 (messages row without preview), player screen ellipsis (R2-17), vi light for every item, R2-7 in vi dark, and the whole ITA-402 set (R2-20 to R2-23: feed post meta line en/vi light/dark at default and DTmax; composer row at DTmax; media placeholder; Comment icon). Board steps: set Larger text to the maximum, open Feed, scroll to a post that is edited ("· edited"), capture en light, vi dark; then default size.

### Verdict per screen

| Screen                                   | Verdict                                                                                      |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| Shell: header sheet, tab bar             | **Sign-off** (R3-3, R3-5, R3-6, R3-7 as minors)                                              |
| Feed                                     | **Sign-off at default** (as round 2). **DTmax: not signed**, ITA-402 has no capture (R2-20)  |
| Courts list and map                      | **Sign-off** (R2-4, R2-5 closed)                                                             |
| Court detail                             | **Default: sign-off. DTmax: not yet**: hero fixed, but R3-1 (title) and chips never captured |
| Booking                                  | **Sign-off** (R3-4)                                                                          |
| Tournaments                              | **Sign-off**                                                                                 |
| Notifications, Messages, Player, Profile | **Sign-off** (R3-7, R3-8; R2-15 and player ellipsis pending capture)                         |

Mobile sign-off: no

## Round 4 (ITA-426, 2026-12-01)

Reviewed `mobile-gaps/R3-fixes/` (ITA-425, commits ae5bbee, 5cb1e90) and the board captures `mobile-gaps/round4-board/` (ITA-427, build 5cb1e90, iPhone 17, player2): feed en light/vi dark at default and DTmax, composer at DTmax, post media and pills, messages row without preview, player "..." button, court at DTmax (top, and scrolled one screen, light and dark), booking slots at DTmax, profile district search, and vi light for feed, courts, court, booking, tournaments, notifications, messages, profile (spot-checked feed and the others for layout).

### Closed (seen in a capture)

- **R3-1 (major, closed).** Court title is capped at two lines at DTmax (`round4-board/court-en-light-DTmax.png`). After one scroll the address, "3 courts", the rating and status chips, Call and Message are visible (`court-scrolled-en-dark-DTmax.png`). The chips-in-the-sheet part of R2-10 is now seen. See R4-1 for a leftover hierarchy issue.
- **R2-20 (major, closed).** Edited-post meta line wraps inside the card at DTmax in en light and vi dark (`feed-edited-en-light-DTmax.png`, `feed-edited-vi-dark-DTmax.png`); at default it is one line in en and vi (`post-media-en-light.png`, `feed-vi-light.png`).
- **R2-21 composer (closed).** Composer avatar is centred with the Post button at DTmax (`composer-en-light-DTmax.png`); the badge half is R3-3 below.
- **R2-22 (closed).** Media placeholders are grey rounded tiles with a 2-up layout (`post-media-en-light.png`).
- **R2-23 (closed).** Comment uses the outline bubble, same set and size as the Like heart, en and vi.
- **R2-15 (closed).** Row without a preview: name is centred against the avatar, time right-aligned (`messages-nopreview-en-light.png`). **R2-17 (closed).** The player "..." is a 44 pt outlined circle with centred dots, spaced like the other buttons (`player-menu-en-light.png`).
- **R3-2 (closed).** Court lines start below the back/share row in light and dark.
- **R3-5 (closed).** Wrapped pill has room at the left edge (`R3-fixes/find-en-light-DTmax.png`).
- **R3-7 (closed).** Single ring on the dark back button (`R3-fixes/notifications-en-dark-DTmax.png`).
- **R3-8 (closed).** District search has the search icon and a placeholder, province group headers are visible (`profile-district-search-en-light.png`).
- **R3-9 (closed).** vi light is now captured for all listed screens; no layout break seen.

### Remaining findings (all minor, none blocks sign-off)

- R4-1 (minor, largest text). Court detail DTmax: the address (about 3x) is visibly larger than the capped title (1.6x), so the hierarchy is inverted (`court-en-light-DTmax.png`, `court-scrolled-en-dark-DTmax.png`). Cap address and "3 courts" at the same scale as the title (or lower).
- R4-2 (minor). R3-6 regressed: with autoshrink removed, the vi tab label reads "Câu lạc..." at default size and at DTmax (`feed-vi-light.png`, `feed-edited-vi-dark-DTmax.png`). "…" appears where the text would fit with a smaller label or the slot sharing the width; the other four labels fit. Use `adjustsFontSizeToFit` on that label only with a min scale, or give the five slots width by content, or the short label "CLB".
- R4-3 (minor). R3-3 still open: the "9+" badge overlaps the top right of the bell icon and nearly touches the avatar ring, at every size and mode (`feed-vi-light.png`, `messages-nopreview-en-light.png`). Move the badge about 4 pt up and right and give the avatar 4 pt gap. Title centring is accepted as native behaviour.
- R4-4 (minor, largest text). Feed post header at DTmax: the avatar sits above the name, not centred with the name block, and the name/meta column is indented from the card text (`feed-edited-en-light-DTmax.png`). Let the avatar share the first row with the name.
- R4-5 (minor). R3-4: booking slot chip still peeks half-cut at the right edge at DTmax (`booking-slots-en-light-DTmax.png`). The fade is gone, so it now reads as a horizontally scrolling row, which is acceptable; the clipped "70.000 ₫" text inside the chip is not ideal. Left as a ticket.

### Verdict per screen

| Screen                                   | Verdict                                                       |
| ---------------------------------------- | ------------------------------------------------------------- |
| Shell: header sheet, tab bar             | **Sign-off** (R4-2, R4-3 minors)                              |
| Feed                                     | **Sign-off**, default and DTmax (R2-20 to R2-23 closed; R4-4) |
| Courts list and map                      | **Sign-off**                                                  |
| Court detail                             | **Sign-off**, default and DTmax (R3-1 closed; R4-1)           |
| Booking                                  | **Sign-off** (R4-5)                                           |
| Tournaments                              | **Sign-off**                                                  |
| Notifications, Messages, Player, Profile | **Sign-off** (R2-15, R2-17, R3-7, R3-8 closed)                |

Mobile sign-off: yes
