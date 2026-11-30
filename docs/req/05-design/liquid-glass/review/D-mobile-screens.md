# Liquid Glass design review D: mobile screens (ITA-142)

Reviewer: Liam (Designer). Date: 2026-11-30. Basis: the iPhone 17 / iOS 26.2 / Expo Go captures in `docs/qa/evidence/liquid-glass/mobile-shell/` (ITA-132 hand-off, light, dark, reduce transparency, largest text). Mockups: `mockups/png/*-mobile*.png`; rules `02` and `04`. Copies of the images used below are in `D-mobile-screens/`.

**Important: the evidence this task expected does not exist.** `docs/qa/evidence/liquid-glass/mobile-screens/` (ITA-134, 136, 138) holds only READMEs saying "simulator screenshots pending manual check". So **court detail, booking and tournaments have no capture at all** and I cannot sign them off. Feed, notifications, messages, courts list and profile were reviewed from the shell captures (ITA-132), which were taken before the screen work of ITA-134/136/138 landed, so some of what I flag may already be fixed. Re-capture is needed to confirm (see "Captures needed").

## Verdict: **NOT YET SIGN-OFF**. 0 blockers, 4 major gaps, 5 minors; 3 screens not reviewable

| Screen        | Verdict                      | Notes                                                                                                                                                                  |
| ------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feed          | **Gaps** (G1, G2)            | Solid cards, pill tabs, solid composer, dark mode coherent, tab bar floating. Post actions are text links, header is flat.                                             |
| Notifications | **Gaps** (G3)                | Solid rows, grouped, avatars. No "Mới/New" chip visible, no "mark all read", header flat. Only en-light, en-dark, vi-light captured.                                   |
| Messages      | **Sign-off** with m1, m2     | Solid rows, teal unread badge with number, bold unread preview. Search missing, last-message preview missing on read rows.                                             |
| Courts (list) | **Gaps** (G4)                | Filters are solid, no blur over content. Price chips wrap into three rows and push the list below the fold; Dynamic Type max breaks the layout. Map view not captured. |
| Court detail  | **Not reviewable**           | No capture.                                                                                                                                                            |
| Booking       | **Not reviewable**           | No capture.                                                                                                                                                            |
| Profile       | **Sign-off** with m3, m4, m5 | Shown here is the "more" profile (settings), not the public player page of the mockup. Status chips have icon + text (pass).                                           |
| Tournaments   | **Not reviewable**           | No capture.                                                                                                                                                            |

What passes (measured from images): content is solid, glass limited to the tab bar and header; reduce-transparency toggle present with explanation; win/loss chips carry icon + text; unread badge has text; dark theme uses a distinct teal and keeps contrast; Vietnamese strings fit in the tab bar at default size.

## Gaps

| #   | Sev   | Gap                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Screenshot                                                                                                                      | Fix                                                                                                                                                                                                                        | Task                                                                           |
| --- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| G1  | major | Feed post actions ("Like", "3 likes", "0 comments", "Edit", "Delete") are an inline row of small text links, about 22 pt high; counts and actions are mixed. Mockup: counts line, divider, two full-width pill buttons Like / Comment (44 pt), and a "..." menu for secondary actions. Below the 44 pt target (`02` §10).                                                                                                                              | `feed-en-light.png` vs `mockup-feed-en-mobile.png`                                                                              | Counts as one 14 pt line; Like and Comment as two solid secondary pill buttons, min height 44, icon + label; Edit / Delete / Report into a "..." menu.                                                                     | proposed: "Liquid Glass gap (mobile): feed post actions"                       |
| G2  | major | Feed and the other tab screens have a **flat, edge-to-edge header** and a plain flat canvas. Mockup: a glass sheet header with large radius and shadow, on a soft teal wash canvas, tabs `All / Following / Clubs`, an avatar + one-line composer, a "+" FAB. Built: no depth difference between header and content, canvas is flat grey, composer is a multi-line box with a separate "Add photos" row and counter. The screen reads as pre-redesign. | `feed-en-light.png`, `feed-en-dark.png` vs `mockup-feed-en-mobile.png`; same for `messages-en-light.png`, `courts-en-light.png` | Header: glass regular with bottom radius 28 and e2 shadow; canvas gradient from tokens (`03`); apply to all tab screens through the shell. Composer: avatar + single-line input + "Post", photos behind an icon.           | proposed: "Liquid Glass gap (mobile): glass header and canvas on tab screens"  |
| G3  | major | Notifications: unread rows are not distinguished. The mockup shows a "New" outline chip and a bold title; here every row looks read. State carried by nothing, and the "Mark all as read" action is missing from the header. Header is a bare back chevron in a faint circle.                                                                                                                                                                          | `notifications-en-light.png` vs `mockup-notifications-en-mobile.png`                                                            | Unread rows: bold title + "New / Mới" chip (icon-free text is enough, 14 pt); "Mark all as read" outline button with check icon in the header; day group labels as in the mockup (sentence case, not all caps).            | proposed: "Liquid Glass gap (mobile): notifications unread state and mark-all" |
| G4  | major | Courts list: filters take over a screen. Price chips ("Up to 80,000 VND/hour" etc.) wrap to three rows, then Open now, list/map, "Suggest a court"; the first result starts after roughly 55 % of the screen. At largest text the search input clips its placeholder and the filter selects truncate to "Tất...". Mockup: search + bell on one row, one row of pill filters (city, Price, Open now, Indoor).                                           | `courts-en-light.png`, `courts-vi-dark-DTmax.png` vs `mockup-courts-en-mobile.png`                                              | One horizontally scrolling chip row (city, Price opens a sheet, Open now, Indoor); search with magnifier icon in the header row; at large text let chips scroll and inputs grow in height (`minHeight`, not fixed height). | proposed: "Liquid Glass gap (mobile): courts filter row and large text"        |

## Minor gaps (not filed)

- m1. Messages: no search field (mockup has one); read rows show no last-message preview in the capture (only the unread row does), maybe empty test data.
- m2. Messages: unread row has no tinted background as the mockup's first row does; the badge alone carries it (acceptable, it has a number).
- m3. Profile (settings): "Sign out", "Player profile", "Notifications", "My bookings", "Delete account" are five identical grey full-width bars; Delete account (destructive) is styled like the rest. ITA-138 says actions moved under the name with a "..." menu, re-capture to confirm.
- m4. Profile: Language buttons use a different green (`#10a37f`-like) from the brand teal; use `primary`.
- m5. Feed dark: the avatar in the header is a bare "PT" with no circle (light has one).
- Carried from the shell: the simulator renders blur + tint, less refractive than the mockups (known, documented in ITA-132); Android solid fallback only unit-tested.

## Captures needed (board)

Please save to `docs/qa/evidence/liquid-glass/mobile-screens/` as `<screen>-<vi|en>-<light|dark>[-rt][-DTmax].png`, from a build that includes ITA-134, ITA-136, ITA-138. Steps: `pnpm --filter mobile start --port 8082`, `i`, sign in as a seeded player; `xcrun simctl ui booted appearance dark|light`; `xcrun simctl ui booted content_size accessibility-extra-extra-extra-large`; Profile > "Reduce transparency"; `xcrun simctl io booted screenshot <name>.png`.

1. Courts: Map view (vi light, en dark).
2. Court detail: top of page and scrolled to reviews (vi light, en dark, one rt, one DTmax).
3. Booking: slots grid, one slot selected with the hold panel visible, payment options (vi light, en dark, one DTmax).
4. Tournaments: list and one detail (vi light, en dark, one DTmax).
5. Re-take feed, notifications (with an unread row and the vi dark case), messages, profile in vi/en, light/dark, plus feed rt, so G1 to G4 can be confirmed or dropped.

I will review the new captures and update this file (sign-off or gaps for the three missing screens).

## Side by side (built left, mockup right)

| Built                                                         | Mockup                                                                       |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| ![feed](D-mobile-screens/feed-en-light.png)                   | ![feed mockup](D-mobile-screens/mockup-feed-en-mobile.png)                   |
| ![notifications](D-mobile-screens/notifications-en-light.png) | ![notifications mockup](D-mobile-screens/mockup-notifications-en-mobile.png) |
| ![messages](D-mobile-screens/messages-en-light.png)           | ![messages mockup](D-mobile-screens/mockup-messages-en-mobile.png)           |
| ![courts](D-mobile-screens/courts-en-light.png)               | ![courts mockup](D-mobile-screens/mockup-courts-en-mobile.png)               |
| ![profile](D-mobile-screens/profile-en-light.png)             | ![profile mockup](D-mobile-screens/mockup-profile-en-mobile.png)             |

Also: `D-mobile-screens/feed-en-dark.png`, `D-mobile-screens/courts-vi-dark-DTmax.png` (G4, largest text).
