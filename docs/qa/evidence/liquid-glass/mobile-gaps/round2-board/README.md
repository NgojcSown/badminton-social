# Board captures for review D round 2 (ITA-206)

These were captured by the board on 2026-12-01 between 00:54 and 00:58 local, answering Liam's list of four missing items.

- **Device:** iPhone 17 simulator, Expo Go.
- **Build:** Metro on port 8081, serving the main working tree.
- **Account:** `player2@test.local`.
- **Text size:** DTmax means `accessibility-extra-extra-extra-large`, applied with `simctl ui content_size` before the screen was opened. These DTmax captures were checked to be at the largest size.

| Liam's item | Files |
| --- | --- |
| 1. Tournament detail at largest text, en/vi, light/dark | `tournament-{en,vi}-{light,dark}-DTmax` |
| 2. Tab bar in vi at largest text | `tabbar-vi-{light,dark}-DTmax`. It replaces ITA-185's `tabbar-vi-DTmax`, which was not at largest text. |
| 3. Court detail, vi dark and en light, default size, top and scrolled | `court-vi-dark`, `court-scrolled-vi-dark`, `court-en-light`, `court-scrolled-en-light` |
| 4. ITA-175 (G2) feed composer | `feed-ita175-{en,vi}-{light,dark}`, `feed-ita175-en-light-DTmax` |

## Seen while capturing

- **Tournament detail at DTmax:** the title takes four lines, and the status chip's "i" icon sits tight against "In progress".
- **Feed at DTmax (vi):** the post meta line "55 phút trước · đã" reaches the card's right edge before it wraps.
- **Court header:** the "Closed" chip is correct, because the captures were taken at about 01:00 and the court opens at 06:00.
