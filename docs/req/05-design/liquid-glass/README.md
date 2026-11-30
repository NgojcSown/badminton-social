# Liquid Glass redesign proposal (ITA-111)

Design-only proposal: re-evaluation, direction, tokens, accessibility rules, mockups (vi/en, mobile/web, light/dark), feasibility and rollout. **No product code or tokens were edited.** Awaiting CTO approval; BA may comment.

## Documents

| #   | File                                             | Content                                                                                             |
| --- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| 1   | [01-reevaluation.md](01-reevaluation.md)         | Which screens, R1 findings (UX-001…037) and tasks ITA-79…94 the style changes                       |
| 2   | [02-design-direction.md](02-design-direction.md) | Layers, where glass is and is not used, blur levels, depth, radii, motion, light/dark, brand colour |
| 3   | [03-token-proposal.md](03-token-proposal.md)     | Diff against `tokens.ts` (described, not applied)                                                   |
| 4   | [04-accessibility.md](04-accessibility.md)       | Mandatory rules: WCAG AA on glass, reduce transparency, reduce motion, Dynamic Type                 |
| 5   | this README + `mockups/`                         | Mockup index below                                                                                  |
| 6   | [06-feasibility.md](06-feasibility.md)           | Expo/React Native and web build notes, performance, dependencies (none installed)                   |
| 7   | [07-rollout.md](07-rollout.md)                   | Phased task list for CTO                                                                            |

Tool: `node tools/glass-contrast.mjs` reproduces every contrast figure in `03` and `04` (exits non-zero on failure).

## Mockups

HTML sources are in `mockups/html/` (open in a browser; they link `mockups/glass.css`). PNGs are in `mockups/png/` (mobile 390×844 at 2×, web 1280×800 at 1×). Illustrations are drawn in CSS and SVG; no external assets, fonts or images. Names, courts and prices are fictional sample data.

File pattern: `<screen>-<vi|en>-<mobile|web>[-dark][-rt|-ax].png`. Light mode for all screens on mobile and web; dark for every mobile screen and for web feed, courts and shell.

| Screen                | Note                                                                                              | vi mobile                                                                                             | en mobile                                                                                             | vi web                                      | en web                                      |
| --------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------- |
| SCR-07 Feed           | Floating glass header and tab bar; solid post cards; FAB                                          | [png](mockups/png/feed-vi-mobile.png) · [dark](mockups/png/feed-vi-mobile-dark.png)                   | [png](mockups/png/feed-en-mobile.png) · [dark](mockups/png/feed-en-mobile-dark.png)                   | [png](mockups/png/feed-vi-web.png)          | [png](mockups/png/feed-en-web.png)          |
| SCR-15 Courts map     | Full-bleed map, floating glass search/filters, clusters, marker sheet (mobile) / left panel (web) | [png](mockups/png/courts-vi-mobile.png) · [dark](mockups/png/courts-vi-mobile-dark.png)               | [png](mockups/png/courts-en-mobile.png) · [dark](mockups/png/courts-en-mobile-dark.png)               | [png](mockups/png/courts-vi-web.png)        | [png](mockups/png/courts-en-web.png)        |
| SCR-16 Court detail   | Hero with glass back/share, solid info and reviews, sticky glass booking bar                      | [png](mockups/png/court-vi-mobile.png) · [dark](mockups/png/court-vi-mobile-dark.png)                 | [png](mockups/png/court-en-mobile.png) · [dark](mockups/png/court-en-mobile-dark.png)                 | [png](mockups/png/court-vi-web.png)         | [png](mockups/png/court-en-web.png)         |
| SCR-24 Booking (R3)   | Date strip, slot grid (icon + text states), payment choice, sticky glass summary                  | [png](mockups/png/booking-vi-mobile.png) · [dark](mockups/png/booking-vi-mobile-dark.png)             | [png](mockups/png/booking-en-mobile.png) · [dark](mockups/png/booking-en-mobile-dark.png)             | [png](mockups/png/booking-vi-web.png)       | [png](mockups/png/booking-en-web.png)       |
| SCR-06 Player profile | Follow/Message under name, ⋯ menu, rating chart, W/L chips                                        | [png](mockups/png/profile-vi-mobile.png) · [dark](mockups/png/profile-vi-mobile-dark.png)             | [png](mockups/png/profile-en-mobile.png) · [dark](mockups/png/profile-en-mobile-dark.png)             | [png](mockups/png/profile-vi-web.png)       | [png](mockups/png/profile-en-web.png)       |
| SCR-18 Tournaments    | Segmented control, status chips, solid cards                                                      | [png](mockups/png/tournaments-vi-mobile.png) · [dark](mockups/png/tournaments-vi-mobile-dark.png)     | [png](mockups/png/tournaments-en-mobile.png) · [dark](mockups/png/tournaments-en-mobile-dark.png)     | [png](mockups/png/tournaments-vi-web.png)   | [png](mockups/png/tournaments-en-web.png)   |
| SCR-12/13 Messages    | Conversation list; web two-pane with glass composer                                               | [png](mockups/png/messages-vi-mobile.png) · [dark](mockups/png/messages-vi-mobile-dark.png)           | [png](mockups/png/messages-en-mobile.png) · [dark](mockups/png/messages-en-mobile-dark.png)           | [png](mockups/png/messages-vi-web.png)      | [png](mockups/png/messages-en-web.png)      |
| SCR-14 Notifications  | Grouped rows, "Mới/New" chip, mark all read                                                       | [png](mockups/png/notifications-vi-mobile.png) · [dark](mockups/png/notifications-vi-mobile-dark.png) | [png](mockups/png/notifications-en-mobile.png) · [dark](mockups/png/notifications-en-mobile-dark.png) | [png](mockups/png/notifications-vi-web.png) | [png](mockups/png/notifications-en-web.png) |
| Tab bar / header      | Content scrolling under glass bars; web avatar menu with Reduce transparency row                  | [png](mockups/png/shell-vi-mobile.png) · [dark](mockups/png/shell-vi-mobile-dark.png)                 | [png](mockups/png/shell-en-mobile.png) · [dark](mockups/png/shell-en-mobile-dark.png)                 | [png](mockups/png/shell-vi-web.png)         | [png](mockups/png/shell-en-web.png)         |

Web dark: `feed`, `courts`, `shell` (`*-web-dark.png`).

Accessibility states:

- Reduce transparency (solid fallback): [feed vi](mockups/png/feed-vi-mobile-rt.png), [feed en](mockups/png/feed-en-mobile-rt.png), [shell dark vi](mockups/png/shell-vi-mobile-dark-rt.png), [shell dark en](mockups/png/shell-en-mobile-dark-rt.png)
- Largest text size (tab bar grows, labels capped at 1.35×; body at 200%): [vi](mockups/png/shell-vi-mobile-ax.png), [en](mockups/png/shell-en-mobile-ax.png)

Regenerate: `CHROME_PATH=<chrome> PW_MODULE=<playwright-core index.mjs> node mockups/src/build.mjs --png` (from the repo root: `docs/req/05-design/liquid-glass/mockups/src/build.mjs`). Without `--png` it only rewrites the HTML.

## Decision: mobile tab set (ITA-186, board, 2026-11-30)

The built tab set is the intended one: **Bảng tin / Feed, Bạn chơi / Find, Câu lạc bộ / Clubs, Sân cầu / Courts, Tin nhắn / Messages**. Profile, Tournaments, Rankings and bookings open from the header avatar. The earlier mockup set (Tìm bạn, Sân, Thêm) drifted from `01-reevaluation.md` (ITA-91: "The tab structure and bell are kept") and `07-rollout.md` phase 3b. The shell mockups now use the built set, labels and icons (newspaper, people, shield, pin, chat), with the badge on Messages. Profile and Tournaments render with no active tab.

Label fit (input for ITA-185): the five tabs share the capsule equally (about 70 px each at 390 px). Longest labels "Câu lạc bộ" and "Messages" fit on one line at default size. At the largest-text capture (13.5 px) "Messages" fits with about 5 px to spare, so it has no room to grow further; labels clamp to two lines (as built, `numberOfLines={2}`). Check the real device at AX sizes.

## Limits

- Mockups are static HTML renderings of the proposal, not the real app; blur is Chrome `backdrop-filter`. Native iOS/Android rendering is not shown (no simulator access).
- Dark mode is checked by contrast calculation and mockups only; no device check.
- Library capabilities in `06` need the Phase 0 spike to confirm.
- Task statuses in `01` are from my scan on 2026-11-28; CTO to confirm.
