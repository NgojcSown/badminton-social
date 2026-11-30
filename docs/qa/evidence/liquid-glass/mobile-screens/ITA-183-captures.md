# ITA-183 board captures for review D (ITA-142)

These were captured by the board on 2026-11-30 between 13:44 and 14:06 local.

- **Device:** iPhone 17 simulator (iOS 26), Expo Go.
- **Build:** Metro on port 8081, serving the main working tree. It includes ITA-134, ITA-136 and ITA-138.
- **Account:** `player2@test.local`. The language was switched with the in-app switch for the vi captures and set back to en afterwards.
- **Method:** each screen was opened by deep link (`exp://127.0.0.1:8081/--/<route>`). Light and dark came from `xcrun simctl ui appearance`, and the largest text from `content_size accessibility-extra-extra-extra-large`. Reduce transparency was turned on with the toggle on Profile.
- **Images:** full resolution, 1206×2622.

Naming: `<screen>-<vi|en>-<light|dark>[-rt][-DTmax].png`.

| Review D item | Files |
| --- | --- |
| 1. Courts map | `courts-map-vi-light`, `courts-map-en-dark`, plus the list view `courts-list-en-dark` |
| 2. Court detail, top and scrolled to reviews | `court-vi-light`, `court-reviews-vi-light`, `court-en-dark`, `court-reviews-en-dark`, `court-en-dark-rt`, `court-en-dark-DTmax` |
| 3. Booking: slot grid with one slot selected, summary, hold panel with payment options | `booking-vi-light`, `booking-summary-vi-light`, `booking-hold-vi-light`, `booking-en-dark`, `booking-slots-en-dark`, `booking-summary-en-dark`, `booking-hold-en-dark`, `booking-en-dark-DTmax` |
| 4. Tournaments, list and one detail | `tournaments-vi-light`, `tournament-detail-vi-light`, `tournaments-en-dark`, `tournament-detail-en-dark`, `tournaments-en-dark-DTmax` |
| 5. Re-takes | `feed-*`, `notifications-*` (unread rows, including vi dark), `messages-*`, `profile-*` (the edit form) in vi/en and light/dark; `feed-en-dark-rt` |
| Extra: player profile (the mockup `profile`) | `player-{vi,en}-{light,dark}` |

## Notes

- The two booking holds created for the hold-panel captures were released at once, so no booking was left behind.
- The `booking-*` screens are for court "Demo · Sân Cầu Lông Cầu Giấy" on Tue 01/12. Sân 1 08:00 and 10:00 show "Yours" because QC already holds those bookings for player2.
- The demo court has no reviews, so its review section shows the empty state and the write-a-review form.
- **Not captured:** Android, and the rt or DTmax variants beyond those listed above.
