# ITA-200 court hero and status bar scrim

Captures (iPhone 17 simulator, iOS 26.2, Expo Go, Metro 8082): `court-en-{light,dark}.png` (top) and
`court-en-{light,dark}-scrolled.png` (glass header fading in under the status bar).

Status-bar text (foreground token) on the hero scrim (canvas token at 0.72 over the worst backdrop: photo
white/black, or the card+wash placeholder): light 8.31:1 worst, dark 7.26:1 worst; placeholder 15.4:1 / 15.6:1. All >= 4.5:1.

No favourites feature exists in the app, so no heart button was added (c2).

Pending board check at final verification: vi captures, and the reduce-transparency case (Settings > Display >
Reduce transparency on, open a court, scroll: header is solid, no blur). Reduce motion on: header appears with no fade.
