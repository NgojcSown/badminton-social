# ITA-198 court detail and booking at largest text

Captures (iPhone 17 simulator, iOS 26.2, Expo Go, Metro 8082): `court-*` and `booking-*` and `booking-selected-*`
for vi/en x light/dark x default/`-DTmax` (accessibility-extra-extra-extra-large). `hold-en-light.png` and
`hold-online-en-light.png` show the hold panel with the radio icons and one primary action.

Pending board check at final verification: hold -> "Pay online (sandbox)" -> Continue to payment -> sandbox checkout
-> back to the app shows "Confirmed". The checkout page is served by the web app, which was not running here
(port 3000 is off limits), so the in-app browser showed "can't connect". Steps: start web on its own port,
set EXPO_PUBLIC_WEB_URL to it, repeat the flow on any bookable demo court.
