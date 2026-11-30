# ITA-136 mobile courts map, court detail, booking (Liquid Glass)

Status: code done, simulator screenshots **pending manual check** (not driven in this run).

Board steps (Expo Go, `pnpm --filter mobile start --port 8082`):
1. Courts tab (vi/en, light/dark): filter panel is a glass strip over the canvas; map view marker card is opaque strong tint (no blur over the map). Compare `courts-{vi,en}-mobile{,-dark}.png`.
2. Open a court: hero with glass back/share, solid info/review cards, sticky glass bar (price + Book a court scrolls to the booking section). Compare `court-*-mobile*.png`.
3. Booking: slot cells show time, price and icon + state text; payment options are bordered cards; summary/hold panels are glass. Compare `booking-*-mobile*.png`.
4. Hold -> pay (online sandbox) -> return to /pay/result or in-app: still reaches "Confirmed".
Save screenshots here as `<screen>-<lang>-<scheme>.png`.
