# ITA-405 detail fixes, review D round 2 (R2-1, R2-2, R2-4 to R2-9, R2-12 to R2-19, R2-25, R2-26)

iPhone 17 simulator, iOS 26.2, Expo Go, Metro 8083. Captures are `<screen>-<lang>-<scheme>[-DTmax].png`
(DTmax = accessibility-extra-extra-extra-large).

| Item | Status | Capture |
|---|---|---|
| R2-1 header sheet slivers | fixed here: tabs navigator + wrapper use the `canvas` token behind the sheet | `feed-tabbar-en-light`, `feed-tabbar-en-dark`, `courts-en-dark` |
| R2-2, R2-26 tab bar padding / label gap | fixed here: capsule `px-3`, `gap-1` between tabs | `tabbar-en-dark-DTmax`, `tabbar-vi-dark-DTmax`, `messages-en-light` |
| R2-4 "Any price" fade | fixed here: fade only while the row can still scroll, 6 pt wide | `courts-en-dark`, `courts-en-light` |
| R2-5 card leading at largest text | fixed here: 20 pt leading (1.25x) for title and address when fontScale >= 1.6 | `courts-en-dark-DTmax` |
| R2-6 sticky bar helper | fixed here: "Select a slot to book" / "Hold your selected slot in the booking section" (only on bookable courts) | `booking-slots-en-light`, `booking-selected-en-light-DTmax` |
| R2-7 slot chip clip | fixed here: row snaps to chip starts (first visible chip is flush left, never cut on the left); the right edge still shows a partial next chip as scroll cue, so "peek < 24 pt" is not guaranteed | `booking-slots-snapped-en-light-DTmax` |
| R2-8 filters chevron | fixed here: Ionicons chevron, 16 pt right padding | `tournaments-en-dark`, `tournaments-collapsed-en-dark` |
| R2-9, R2-25 In progress chip | fixed here: success tone (as Registration open), 8 pt icon gap | `tournaments-en-dark`, `tournaments-vi-dark` |
| R2-12 notification lines | fixed here: title, body (2 lines) and time on separate lines, no "·" | `notifications-en-light`, `notifications-vi-dark` |
| R2-13 unread tint, New chip | fixed here: `border-primary bg-primary/10` like unread messages, success-tone chip | `notifications-en-light`, `notifications-en-dark`, `notifications-vi-dark` |
| R2-14 back button ring (light) | fixed here: token ring on the stack back button (all stack screens) | `notifications-en-light` |
| R2-15 messages row without preview | fixed here: empty preview line is no longer rendered | pending board check (needs a conversation without messages) |
| R2-16 messages search border | fixed here: `border-border bg-card` like the cards | `messages-en-light`, `messages-en-dark`, `messages-vi-dark` |
| R2-17 "..." glyph | fixed here: 22 pt ellipsis icon (profile, player, chat, post menus) | `profile-ellipsis-en-light` |
| R2-18 district picker | fixed here: search field and districts grouped under province headers | `profile-districts-en-dark` |
| R2-19 privacy chip | fixed here: short chip labels, explanation as helper line | `profile-privacy-en-light` |

Not captured on the simulator (marked pending board check at final verification):
- R2-15: open Messages with a conversation that has no messages; the name should be centred against avatar and time.
- Player screen "..." (R2-17): Find > open a player; the ellipsis is the same `MoreIcon` as on Profile.
- vi + light for every item, and DTmax for R2-7 in vi dark: Profile > Language > Tiếng Việt, then Settings > Display > Larger text.
