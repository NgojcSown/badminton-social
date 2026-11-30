# ITA-197 mobile detail fixes: captures

- **Device:** iPhone 17 simulator (iOS 26.2), Expo Go, Metro on 8081 serving the main working tree.
- **Account:** `player2@test.local` (already signed in), language en.
- **Method:** deep links (`exp://127.0.0.1:8081/--/<route>`), `xcrun simctl ui appearance light|dark`, `content_size large` (default) and `accessibility-extra-extra-extra-large` (DTmax).
- **Naming:** `<screen>-en-<light|dark>[-DTmax].png`. Screens: courts, court (Demo · Sân Cầu Lông Cầu Giấy), tournaments, profile, messages, notifications, bookings.

| Item | Where to look |
| --- | --- |
| M1 hero back/share | `court-*`: vector chevron and share icons centred in a fixed 44 pt glass disc; not clipped at DTmax |
| M2 book bar | `court-*-DTmax`: bar text capped at 1.35x, price visible, bottom padding = safe-area inset; the bar is in flow, so content ends above it |
| M3 avatar | header "PT" in every tab capture and `profile-*`: 1 px `control` ring on `bg-secondary` |
| M4 switch | `courts-*` "Open now", Profile display prefs: off track and iOS background = `control`, on track = `primary`. iOS 26's Liquid Glass switch ignores `thumbColor`, so the thumb stays the system white (on the `control` track it is 3.4:1 in dark) |
| M6 tournaments chips | `tournaments-*-DTmax`: one scroll row per group, single line, text capped at 1.15x |
| M7 picker chevron | `courts-*`: Ionicons chevron-down 16 pt, `muted`, 12 pt gap |
| M8 price chips | `courts-*`: one horizontal scroll row |
| M10 bell badge | `courts-*`: badge centred (min 18 pt, `justify-center`, centred text); bell and avatar both 44 pt targets |
| M11 re-capture | `profile-*`, `messages-*`, `notifications-*`, `bookings-*` in light/dark and DTmax |

## Pending manual check (board)

No tap/scroll automation is available to this agent (no idb or Maestro), so these need a hand pass:

1. **M5 pinned header:** open a court, scroll past the photo. A glass bar with back, the court name and share appears at the top and covers the status bar; scrolling back to the top hides it. Check light/dark and DTmax.
2. **M9 end-of-list inset:** on Courts, Feed, Find, Clubs and Messages, scroll to the end; the last card ends above the floating tab bar.
3. **vi:** switch the language on Profile and repeat the courts, court and tournaments captures in vi light/dark, default and DTmax.
