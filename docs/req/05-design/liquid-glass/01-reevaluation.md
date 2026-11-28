# 01. Re-evaluation: what Liquid Glass changes (ITA-111)

Author: Product Designer. Date: 2026-11-28. Inputs: `../ux-review-r1.md` (37 findings, top-10 fixes), `../ux-review-r1/mobile-board/` (board simulator captures), `packages/ui/src/tokens.ts` as of commit `90e63c3` (ITA-83), SRS screen list `SCR-01…27` (`docs/req/04-system/srs.md` line 620).

## 1. Summary

- **The R1 review found structure and legibility problems, not a lack of style.** Liquid Glass is a skin plus a navigation-layer change. It fixes about 8 of the 37 findings by itself (header, tab bar, map controls, sheets) and leaves 27 untouched, because they are about behaviour, copy, structure or touch size.
- **Where glass can make things worse:** UX-007 (faint control borders), UX-020 (placeholder contrast), UX-018 (small targets) and UX-011 (translucent header letting content show through). Each has a rule in `04-accessibility.md` so glass never lowers a contrast the R1 fixes already won.
- **No open fix task is invalidated.** The open ones (ITA-86, 87, 88, 89) are behaviour or structure and can finish as planned. Two shipped tasks (ITA-80 web header, ITA-91 mobile tabs) get a follow-up restyle in the rollout (`07-rollout.md`), not a redo.
- **Brand stays teal** (`primary` `15 118 110` / dark `45 212 191`). Teal is the only colour that carries meaning; the glass wash behind content adds cyan and indigo at low opacity for depth only (decorative, never text).

## 2. Screens: effect of the new style

"Restyle" = same layout and behaviour, new surfaces and tokens. "Restructure" = layout of the navigation layer changes. "Same" = stays as R1 designed it (solid surfaces, no glass on content).

| SCR   | Screen                                 | Effect              | What changes                                                                                                                                                                |
| ----- | -------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01–03 | Sign-in, sign-up, reset                | Restyle (light)     | Canvas wash behind a solid card; no glass on the form (forms stay solid, see `02`). Field-error work (ITA-88) unaffected.                                                   |
| 04    | Onboarding                             | Restyle             | Same; progress becomes a glass pill header.                                                                                                                                 |
| 05    | My profile and settings                | Restyle             | Cards solid on canvas. New setting row "Reduce transparency" (see `04`).                                                                                                    |
| 06    | Player profile                         | Restyle             | Follow and Message under the name (already ITA-86); rating chart card solid; header glass.                                                                                  |
| 07    | Feed                                   | Restructure (shell) | Floating glass header and tab bar; posts stay solid cards (long text). Composer a floating action button on mobile.                                                         |
| 08    | Find partners                          | Restyle             | Filter chips glass-regular, results solid cards.                                                                                                                            |
| 09–11 | Clubs, club, session                   | Restyle             | Status chips (solid, icon + text) replace grey 12 px text (UX-024).                                                                                                         |
| 12–13 | Inbox, chat                            | Restyle             | Bubbles solid; composer is a floating glass bar; "⋯" menu glass strong (UX-022).                                                                                            |
| 14    | Notifications                          | Restyle             | Rows solid with "New" chip (text, not colour only).                                                                                                                         |
| 15    | Courts map and list                    | **Restructure**     | Full-bleed map, floating glass search and filter header, bottom sheet with marker card (mobile) or left glass panel (web). Over the map, blur is off by default (see `06`). |
| 16    | Court detail                           | **Restructure**     | Hero image with floating glass back/share, sticky glass booking bar. Info, reviews stay solid.                                                                              |
| 17    | Suggest a court                        | Same                | Long form, solid.                                                                                                                                                           |
| 18–20 | Tournaments, detail, rankings          | Restyle             | Segmented control glass, cards solid, status chips. Bracket tables stay solid (tables).                                                                                     |
| 21–23 | Admin queue, courts, submissions       | **Same**            | Dense tables and forms. Tokens only; no glass. Admin is a tool, not a showcase.                                                                                             |
| 24–27 | Booking, history, checkout, owner (R3) | Restyle, new design | Specified here first (`mockups/` booking). Sticky glass summary bar; slot grid solid with icon + text states.                                                               |

## 3. R1 findings: effect of Liquid Glass

Verdict: **Same** = unchanged, fix as written. **Restyle** = fix stands, visual treatment follows the new tokens. **Folded** = the glass shell solves the visual part; the behavioural part of the fix still applies.

| ID          | Verdict           | Note                                                                                                                                                   |
| ----------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| UX-001      | Same              | Admin nav entry is IA.                                                                                                                                 |
| UX-002      | Same              | Report card content.                                                                                                                                   |
| UX-003      | Same              | Admin lists.                                                                                                                                           |
| UX-004      | Folded            | Floating bar has a fixed 64 px height, 6 links, avatar menu (mockup `shell-*-web`). ITA-80 already fixed the behaviour.                                |
| UX-005      | Same              | Profile reflow.                                                                                                                                        |
| UX-006      | Same              | Skip link; must stay the first tab stop above the glass bar.                                                                                           |
| UX-007      | **Restyle, risk** | Control borders must stay ≥ 3:1 on glass and on the solid fallback. Glass never lowers `control`.                                                      |
| UX-008      | Restyle           | Row anatomy unchanged; unread uses a text chip "Mới/New".                                                                                              |
| UX-009      | Folded            | Bell with badge sits in the glass header (mobile) and bar (web).                                                                                       |
| UX-010      | Folded            | Five tabs with icons become a floating glass capsule; active tab is a solid teal capsule with text.                                                    |
| UX-011      | **Restyle, risk** | Header is translucent again (the ITA-91 fix made it opaque). Rule: glass-regular header carries foreground text and icons only; arrow-only back stays. |
| UX-012, 013 | Same              | Profile actions and match rows.                                                                                                                        |
| UX-014, 015 | Same              | Confirm dialog becomes a glass-strong sheet or dialog; behaviour unchanged.                                                                            |
| UX-016      | Same              | Mobile club detail.                                                                                                                                    |
| UX-017      | Restyle           | Clustering and fit-to-filter stay; clusters and marker card get glass.                                                                                 |
| UX-018      | Same, stricter    | Glass controls are pills ≥ 44 px, which helps.                                                                                                         |
| UX-019      | Same              | Field errors.                                                                                                                                          |
| UX-020      | **Risk**          | Placeholder `muted` only on solid input surfaces, never on glass.                                                                                      |
| UX-021      | Same              | Chip rows scroll with a visible edge fade.                                                                                                             |
| UX-022      | Restyle           | Chat menu and blocked banner.                                                                                                                          |
| UX-023–025  | Same              | Chat timestamps, status text, "Dữ liệu mẫu".                                                                                                           |
| UX-026      | Folded            | Large title collapses into the glass header; no duplicate H1.                                                                                          |
| UX-027      | Restyle           | Stars at 24 pt filled, text "4,6 trên 5 sao" kept.                                                                                                     |
| UX-028–032  | Same              | Review order, feed actions, partner filter, skeletons, timezone.                                                                                       |
| UX-033, 034 | Restyle           | Image grid and result row width follow new card radius.                                                                                                |
| UX-035, 036 | Same              | Onboarding layout, duplicate language selector.                                                                                                        |
| UX-037      | Same              | Profile edit loading state.                                                                                                                            |

## 4. Open and recent UX-fix tasks (ITA-79 to ITA-94)

Status is from my task scan on 2026-11-28; CTO should confirm. I have not stopped or changed any of them.

| Task   | Subject                                                 | Verdict                                                                                                                                                                          |
| ------ | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ITA-79 | Moderation usable (UX-001, 002)                         | Valid, unaffected. Admin stays solid.                                                                                                                                            |
| ITA-80 | Web header: fixed height, avatar menu, icons, skip link | **Valid; restyle later.** Behaviour is exactly what the glass bar needs. Phase 3 reskins it.                                                                                     |
| ITA-81 | Confirm dialog and "⋯" menus                            | Valid. Phase 2 gives the dialog a glass-strong surface.                                                                                                                          |
| ITA-82 | Notification rows (web)                                 | Valid; restyle in phase 4.                                                                                                                                                       |
| ITA-83 | Tokens: control border, placeholder, status tokens      | **Valid, becomes the base.** Glass tokens extend it (`03`); nothing in it is redone.                                                                                             |
| ITA-84 | Profile reflow and file input                           | Valid, unaffected.                                                                                                                                                               |
| ITA-85 | Courts map clustering (web)                             | Valid; phase 4 adds glass panel and marker card styling.                                                                                                                         |
| ITA-86 | Other-player profile (in progress)                      | Valid; finish as planned.                                                                                                                                                        |
| ITA-87 | Touch targets ≥ 24 px (todo)                            | Valid, do now. Glass pills are 44 px by design.                                                                                                                                  |
| ITA-88 | Field errors (todo)                                     | Valid, do now.                                                                                                                                                                   |
| ITA-89 | Skeletons, error and not-found pages (todo)             | Valid; skeleton shimmer should use `canvas` and `card` tokens so it reskins for free. Avoid hard-coded greys.                                                                    |
| ITA-90 | Session timezone                                        | Valid, unaffected.                                                                                                                                                               |
| ITA-91 | Mobile 5 tabs, icons, bell, opaque header               | **Valid; shell reskin later.** The tab structure and bell are kept. Opaque header and flat tab bar get replaced in phase 3 with glass. Do not build more on the opaque variants. |
| ITA-92 | Courts map (mobile)                                     | Valid; same note as ITA-85.                                                                                                                                                      |
| ITA-93 | Mobile club detail                                      | Valid, unaffected.                                                                                                                                                               |
| ITA-94 | Notification rows (mobile)                              | Valid; restyle in phase 4.                                                                                                                                                       |

**Would be redone:** none. **Risk to avoid:** any further task that hard-codes colours, shadows or radii instead of using tokens; those would need rework. Suggest CTO adds "use tokens only, no literal colours" to the acceptance criteria of tasks that are still open.
