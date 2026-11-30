# ITA-123 web sweep matrix

Build: production build served on :3200 (snapshot of apps/web/.next taken 2026-11-28 22:48 +07 from a shared working tree), local Supabase, Chrome headless. Cells: `P` = pass (no crash, blank, error overlay, console error/warn, pageerror, >=400 response, or horizontal overflow); `E` = pass, only an expected 4xx on the page itself (not-found, gated route, bad link, /dev/ui is 404 in production by design); `F W-n` = failing (W-1 profiles.discoverable 403 on /partners, W-2 /messages/[id] non-member 403s, W-3 maplibre Worker error, W-4 /favicon.ico 404).
Columns: vi/1280, vi/375, en/1280, en/375. 'Final' = HTTP status of the first response and the URL after redirects (anon is redirected to /sign-in?next=...). Gated routes (/owner/*, /admin/*) for the wrong account show the not-found page (E).

| Route | Account | vi 1280 | vi 375 | en 1280 | en 375 | Final (status -> url) |
|---|---|---|---|---|---|---|
| `/` | anon | F W-4 | P | P | P | 200 -> `/sign-in` |
| `/` | player1 | P | P | P | P | 200 -> `/feed` |
| `/` | player2 | P | P | P | P | 200 -> `/feed` |
| `/` | admin | P | P | P | P | 200 -> `/feed` |
| `/` | owner | P | P | P | P | 200 -> `/feed` |
| `/sign-in` | anon | P | P | P | P | 200 -> `/sign-in` |
| `/sign-in` | player1 | P | P | P | P | 200 -> `/feed` |
| `/sign-in` | player2 | P | P | P | P | 200 -> `/feed` |
| `/sign-in` | admin | P | P | P | P | 200 -> `/feed` |
| `/sign-in` | owner | P | P | P | P | 200 -> `/feed` |
| `/sign-up` | anon | P | P | P | P | 200 -> `/sign-up` |
| `/sign-up` | player1 | P | P | P | P | 200 -> `/feed` |
| `/sign-up` | player2 | P | P | P | P | 200 -> `/feed` |
| `/sign-up` | admin | P | P | P | P | 200 -> `/feed` |
| `/sign-up` | owner | P | P | P | P | 200 -> `/feed` |
| `/forgot-password` | anon | P | P | P | P | 200 -> `/forgot-password` |
| `/forgot-password` | player1 | P | P | P | P | 200 -> `/feed` |
| `/forgot-password` | player2 | P | P | P | P | 200 -> `/feed` |
| `/forgot-password` | admin | P | P | P | P | 200 -> `/feed` |
| `/forgot-password` | owner | P | P | P | P | 200 -> `/feed` |
| `/reset-password` | anon | P | P | P | P | 200 -> `/reset-password` |
| `/reset-password` | player1 | P | P | P | P | 200 -> `/reset-password` |
| `/reset-password` | player2 | P | P | P | P | 200 -> `/reset-password` |
| `/reset-password` | admin | P | P | P | P | 200 -> `/reset-password` |
| `/reset-password` | owner | P | P | P | P | 200 -> `/reset-password` |
| `/onboarding` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fonboarding` |
| `/onboarding` | player1 | P | P | P | P | 200 -> `/feed` |
| `/onboarding` | player2 | P | P | P | P | 200 -> `/feed` |
| `/onboarding` | admin | P | P | P | P | 200 -> `/feed` |
| `/onboarding` | owner | P | P | P | P | 200 -> `/feed` |
| `/feed` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Ffeed` |
| `/feed` | player1 | P | P | P | P | 200 -> `/feed` |
| `/feed` | player2 | P | P | P | P | 200 -> `/feed` |
| `/feed` | admin | P | P | P | P | 200 -> `/feed` |
| `/feed` | owner | P | P | P | P | 200 -> `/feed` |
| `/partners` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fpartners` |
| `/partners` | player1 | F W-1 | F W-1 | F W-1 | F W-1 | 200 -> `/partners` |
| `/partners` | player2 | F W-1 | F W-1 | F W-1 | F W-1 | 200 -> `/partners` |
| `/partners` | admin | F W-1 | F W-1 | F W-1 | F W-1 | 200 -> `/partners` |
| `/partners` | owner | F W-1 | F W-1 | F W-1 | F W-1 | 200 -> `/partners` |
| `/clubs` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fclubs` |
| `/clubs` | player1 | P | P | P | P | 200 -> `/clubs` |
| `/clubs` | player2 | P | P | P | P | 200 -> `/clubs` |
| `/clubs` | admin | P | P | P | P | 200 -> `/clubs` |
| `/clubs` | owner | P | P | P | P | 200 -> `/clubs` |
| `/clubs/c1ab0000-0000-4000-8000-000000000001` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fclubs%2Fc1ab0000-0000-4000-8000-00000000000` |
| `/clubs/c1ab0000-0000-4000-8000-000000000001` | player1 | P | P | P | P | 200 -> `/clubs/c1ab0000-0000-4000-8000-000000000001` |
| `/clubs/c1ab0000-0000-4000-8000-000000000001` | player2 | P | P | P | P | 200 -> `/clubs/c1ab0000-0000-4000-8000-000000000001` |
| `/clubs/c1ab0000-0000-4000-8000-000000000001` | admin | P | P | P | P | 200 -> `/clubs/c1ab0000-0000-4000-8000-000000000001` |
| `/clubs/c1ab0000-0000-4000-8000-000000000001` | owner | P | P | P | P | 200 -> `/clubs/c1ab0000-0000-4000-8000-000000000001` |
| `/courts` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fcourts` |
| `/courts` | player1 | P | P | P | F W-3 | 200 -> `/courts` |
| `/courts` | player2 | F W-3 | F W-3 | F W-3 | P | 200 -> `/courts` |
| `/courts` | admin | P | F W-3 | F W-3 | F W-3 | 200 -> `/courts` |
| `/courts` | owner | F W-3 | F W-3 | F W-3 | P | 200 -> `/courts` |
| `/courts/suggest` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fcourts%2Fsuggest` |
| `/courts/suggest` | player1 | F W-3 | F W-3 | F W-3 | P | 200 -> `/courts/suggest` |
| `/courts/suggest` | player2 | P | P | P | F W-3 | 200 -> `/courts/suggest` |
| `/courts/suggest` | admin | F W-3 | P | P | P | 200 -> `/courts/suggest` |
| `/courts/suggest` | owner | P | P | P | F W-3 | 200 -> `/courts/suggest` |
| `/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fcourts%2F57ed145a-87f2-47ba-823d-ab632f3f09` |
| `/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | player1 | P | P | P | P | 200 -> `/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` |
| `/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | player2 | P | P | P | P | 200 -> `/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` |
| `/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | admin | P | P | P | P | 200 -> `/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` |
| `/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | owner | P | P | P | P | 200 -> `/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` |
| `/courts/b00c0000-0000-4000-8000-000000000001` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fcourts%2Fb00c0000-0000-4000-8000-0000000000` |
| `/courts/b00c0000-0000-4000-8000-000000000001` | player1 | P | P | P | P | 200 -> `/courts/b00c0000-0000-4000-8000-000000000001` |
| `/courts/b00c0000-0000-4000-8000-000000000001` | player2 | P | P | P | P | 200 -> `/courts/b00c0000-0000-4000-8000-000000000001` |
| `/courts/b00c0000-0000-4000-8000-000000000001` | admin | P | P | P | P | 200 -> `/courts/b00c0000-0000-4000-8000-000000000001` |
| `/courts/b00c0000-0000-4000-8000-000000000001` | owner | P | P | P | P | 200 -> `/courts/b00c0000-0000-4000-8000-000000000001` |
| `/sessions/a5e55100-0000-4000-8000-000000000001` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fsessions%2Fa5e55100-0000-4000-8000-00000000` |
| `/sessions/a5e55100-0000-4000-8000-000000000001` | player1 | P | P | P | P | 200 -> `/sessions/a5e55100-0000-4000-8000-000000000001` |
| `/sessions/a5e55100-0000-4000-8000-000000000001` | player2 | P | P | P | P | 200 -> `/sessions/a5e55100-0000-4000-8000-000000000001` |
| `/sessions/a5e55100-0000-4000-8000-000000000001` | admin | P | P | P | P | 200 -> `/sessions/a5e55100-0000-4000-8000-000000000001` |
| `/sessions/a5e55100-0000-4000-8000-000000000001` | owner | P | P | P | P | 200 -> `/sessions/a5e55100-0000-4000-8000-000000000001` |
| `/tournaments` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Ftournaments` |
| `/tournaments` | player1 | P | P | P | P | 200 -> `/tournaments` |
| `/tournaments` | player2 | P | P | P | P | 200 -> `/tournaments` |
| `/tournaments` | admin | P | P | P | P | 200 -> `/tournaments` |
| `/tournaments` | owner | P | P | P | P | 200 -> `/tournaments` |
| `/tournaments/f0a70000-0000-4000-8000-000000000001` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Ftournaments%2Ff0a70000-0000-4000-8000-00000` |
| `/tournaments/f0a70000-0000-4000-8000-000000000001` | player1 | P | P | P | P | 200 -> `/tournaments/f0a70000-0000-4000-8000-000000000001` |
| `/tournaments/f0a70000-0000-4000-8000-000000000001` | player2 | P | P | P | P | 200 -> `/tournaments/f0a70000-0000-4000-8000-000000000001` |
| `/tournaments/f0a70000-0000-4000-8000-000000000001` | admin | P | P | P | P | 200 -> `/tournaments/f0a70000-0000-4000-8000-000000000001` |
| `/tournaments/f0a70000-0000-4000-8000-000000000001` | owner | P | P | P | P | 200 -> `/tournaments/f0a70000-0000-4000-8000-000000000001` |
| `/rankings` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Frankings` |
| `/rankings` | player1 | P | P | P | P | 200 -> `/rankings` |
| `/rankings` | player2 | P | P | P | P | 200 -> `/rankings` |
| `/rankings` | admin | P | P | P | P | 200 -> `/rankings` |
| `/rankings` | owner | P | P | P | P | 200 -> `/rankings` |
| `/messages` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fmessages` |
| `/messages` | player1 | P | P | P | P | 200 -> `/messages` |
| `/messages` | player2 | P | P | P | P | 200 -> `/messages` |
| `/messages` | admin | P | P | P | P | 200 -> `/messages` |
| `/messages` | owner | P | P | P | P | 200 -> `/messages` |
| `/messages/c0c0c0c0-0000-4000-8000-000000000002` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fmessages%2Fc0c0c0c0-0000-4000-8000-00000000` |
| `/messages/c0c0c0c0-0000-4000-8000-000000000002` | player1 | P | P | P | P | 200 -> `/messages/c0c0c0c0-0000-4000-8000-000000000002` |
| `/messages/c0c0c0c0-0000-4000-8000-000000000002` | player2 | F W-2 | F W-2 | F W-2 | F W-2 | 200 -> `/messages/c0c0c0c0-0000-4000-8000-000000000002` |
| `/messages/c0c0c0c0-0000-4000-8000-000000000002` | admin | F W-2 | F W-2 | F W-2 | F W-2 | 200 -> `/messages/c0c0c0c0-0000-4000-8000-000000000002` |
| `/messages/c0c0c0c0-0000-4000-8000-000000000002` | owner | F W-2 | F W-2 | F W-2 | F W-2 | 200 -> `/messages/c0c0c0c0-0000-4000-8000-000000000002` |
| `/notifications` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fnotifications` |
| `/notifications` | player1 | P | P | P | P | 200 -> `/notifications` |
| `/notifications` | player2 | P | P | P | P | 200 -> `/notifications` |
| `/notifications` | admin | P | P | P | P | 200 -> `/notifications` |
| `/notifications` | owner | P | P | P | P | 200 -> `/notifications` |
| `/bookings` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fbookings` |
| `/bookings` | player1 | P | P | P | P | 200 -> `/bookings` |
| `/bookings` | player2 | P | P | P | P | 200 -> `/bookings` |
| `/bookings` | admin | P | P | P | P | 200 -> `/bookings` |
| `/bookings` | owner | P | P | P | P | 200 -> `/bookings` |
| `/profile` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fprofile` |
| `/profile` | player1 | P | P | P | P | 200 -> `/profile` |
| `/profile` | player2 | P | P | P | P | 200 -> `/profile` |
| `/profile` | admin | P | P | P | P | 200 -> `/profile` |
| `/profile` | owner | P | P | P | P | 200 -> `/profile` |
| `/players/22222222-2222-4222-8222-222222222222` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fplayers%2F22222222-2222-4222-8222-222222222` |
| `/players/22222222-2222-4222-8222-222222222222` | player1 | P | P | P | P | 200 -> `/players/22222222-2222-4222-8222-222222222222` |
| `/players/22222222-2222-4222-8222-222222222222` | player2 | P | P | P | P | 200 -> `/players/22222222-2222-4222-8222-222222222222` |
| `/players/22222222-2222-4222-8222-222222222222` | admin | P | P | P | P | 200 -> `/players/22222222-2222-4222-8222-222222222222` |
| `/players/22222222-2222-4222-8222-222222222222` | owner | P | P | P | P | 200 -> `/players/22222222-2222-4222-8222-222222222222` |
| `/players/5eed0000-0000-4000-8000-000000000007` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fplayers%2F5eed0000-0000-4000-8000-000000000` |
| `/players/5eed0000-0000-4000-8000-000000000007` | player1 | P | P | P | P | 200 -> `/players/5eed0000-0000-4000-8000-000000000007` |
| `/players/5eed0000-0000-4000-8000-000000000007` | player2 | P | P | P | P | 200 -> `/players/5eed0000-0000-4000-8000-000000000007` |
| `/players/5eed0000-0000-4000-8000-000000000007` | admin | P | P | P | P | 200 -> `/players/5eed0000-0000-4000-8000-000000000007` |
| `/players/5eed0000-0000-4000-8000-000000000007` | owner | P | P | P | P | 200 -> `/players/5eed0000-0000-4000-8000-000000000007` |
| `/players/77777777-7777-4777-8777-777777777777` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fplayers%2F77777777-7777-4777-8777-777777777` |
| `/players/77777777-7777-4777-8777-777777777777` | player1 | P | P | P | P | 200 -> `/players/77777777-7777-4777-8777-777777777777` |
| `/players/77777777-7777-4777-8777-777777777777` | player2 | P | P | P | P | 200 -> `/players/77777777-7777-4777-8777-777777777777` |
| `/players/77777777-7777-4777-8777-777777777777` | admin | P | P | P | P | 200 -> `/players/77777777-7777-4777-8777-777777777777` |
| `/players/77777777-7777-4777-8777-777777777777` | owner | P | P | P | P | 200 -> `/players/77777777-7777-4777-8777-777777777777` |
| `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` | anon | P | P | P | P | 200 -> `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` |
| `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` | player1 | P | P | P | P | 200 -> `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` |
| `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` | player2 | P | P | P | P | 200 -> `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` |
| `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` | admin | P | P | P | P | 200 -> `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` |
| `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` | owner | P | P | P | P | 200 -> `/pay/checkout?payment=b00e0000-0000-4000-8000-000000000001` |
| `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` | anon | P | P | P | P | 200 -> `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` |
| `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` | player1 | P | P | P | P | 200 -> `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` |
| `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` | player2 | P | P | P | P | 200 -> `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` |
| `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` | admin | P | P | P | P | 200 -> `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` |
| `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` | owner | P | P | P | P | 200 -> `/pay/checkout?payment=99999999-9999-4999-8999-999999999999` |
| `/pay/checkout` | anon | P | P | P | P | 200 -> `/pay/checkout` |
| `/pay/checkout` | player1 | P | P | P | P | 200 -> `/pay/checkout` |
| `/pay/checkout` | player2 | P | P | P | P | 200 -> `/pay/checkout` |
| `/pay/checkout` | admin | P | P | P | P | 200 -> `/pay/checkout` |
| `/pay/checkout` | owner | P | P | P | P | 200 -> `/pay/checkout` |
| `/pay/return?payment=b00e0000-0000-4000-8000-000000000001` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fbookings%3Fpayment%3Db00e0000-0000-4000-800` |
| `/pay/return?payment=b00e0000-0000-4000-8000-000000000001` | player1 | P | P | P | P | 200 -> `/bookings?payment=b00e0000-0000-4000-8000-000000000001&statu` |
| `/pay/return?payment=b00e0000-0000-4000-8000-000000000001` | player2 | P | P | P | P | 200 -> `/bookings?payment=b00e0000-0000-4000-8000-000000000001&statu` |
| `/pay/return?payment=b00e0000-0000-4000-8000-000000000001` | admin | P | P | P | P | 200 -> `/bookings?payment=b00e0000-0000-4000-8000-000000000001&statu` |
| `/pay/return?payment=b00e0000-0000-4000-8000-000000000001` | owner | P | P | P | P | 200 -> `/bookings?payment=b00e0000-0000-4000-8000-000000000001&statu` |
| `/pay/return?payment=bad` | anon | E | E | E | E | 400 -> `/pay/return?payment=bad` |
| `/pay/return?payment=bad` | player1 | E | E | E | E | 400 -> `/pay/return?payment=bad` |
| `/pay/return?payment=bad` | player2 | E | E | E | E | 400 -> `/pay/return?payment=bad` |
| `/pay/return?payment=bad` | admin | E | E | E | E | 400 -> `/pay/return?payment=bad` |
| `/pay/return?payment=bad` | owner | E | E | E | E | 400 -> `/pay/return?payment=bad` |
| `/auth/confirm` | anon | P | P | P | P | 200 -> `/sign-in?error=confirm` |
| `/auth/confirm` | player1 | P | P | P | P | 200 -> `/feed` |
| `/auth/confirm` | player2 | P | P | P | P | 200 -> `/feed` |
| `/auth/confirm` | admin | P | P | P | P | 200 -> `/feed` |
| `/auth/confirm` | owner | P | P | P | P | 200 -> `/feed` |
| `/auth/mobile` | anon | E | E | E | E | 400 -> `/auth/mobile` |
| `/auth/mobile` | player1 | E | E | E | E | 400 -> `/auth/mobile` |
| `/auth/mobile` | player2 | E | E | E | E | 400 -> `/auth/mobile` |
| `/auth/mobile` | admin | E | E | E | E | 400 -> `/auth/mobile` |
| `/auth/mobile` | owner | E | E | E | E | 400 -> `/auth/mobile` |
| `/owner` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fowner` |
| `/owner` | player1 | P | P | P | P | 200 -> `/owner` |
| `/owner` | player2 | P | P | P | P | 200 -> `/owner` |
| `/owner` | admin | P | P | P | P | 200 -> `/owner` |
| `/owner` | owner | P | P | P | P | 200 -> `/owner` |
| `/owner/b00c0000-0000-4000-8000-000000000001` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fowner%2Fb00c0000-0000-4000-8000-00000000000` |
| `/owner/b00c0000-0000-4000-8000-000000000001` | player1 | E | E | E | E | 404 -> `/owner/b00c0000-0000-4000-8000-000000000001` |
| `/owner/b00c0000-0000-4000-8000-000000000001` | player2 | E | E | E | E | 404 -> `/owner/b00c0000-0000-4000-8000-000000000001` |
| `/owner/b00c0000-0000-4000-8000-000000000001` | admin | E | E | E | E | 404 -> `/owner/b00c0000-0000-4000-8000-000000000001` |
| `/owner/b00c0000-0000-4000-8000-000000000001` | owner | P | P | P | P | 200 -> `/owner/b00c0000-0000-4000-8000-000000000001` |
| `/owner/04c273f6-2d5b-4977-806a-6157272d847c` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fowner%2F04c273f6-2d5b-4977-806a-6157272d847` |
| `/owner/04c273f6-2d5b-4977-806a-6157272d847c` | player1 | E | E | E | E | 404 -> `/owner/04c273f6-2d5b-4977-806a-6157272d847c` |
| `/owner/04c273f6-2d5b-4977-806a-6157272d847c` | player2 | E | E | E | E | 404 -> `/owner/04c273f6-2d5b-4977-806a-6157272d847c` |
| `/owner/04c273f6-2d5b-4977-806a-6157272d847c` | admin | E | E | E | E | 404 -> `/owner/04c273f6-2d5b-4977-806a-6157272d847c` |
| `/owner/04c273f6-2d5b-4977-806a-6157272d847c` | owner | E | E | E | E | 404 -> `/owner/04c273f6-2d5b-4977-806a-6157272d847c` |
| `/owner/99999999-9999-4999-8999-999999999999` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fowner%2F99999999-9999-4999-8999-99999999999` |
| `/owner/99999999-9999-4999-8999-999999999999` | player1 | E | E | E | E | 404 -> `/owner/99999999-9999-4999-8999-999999999999` |
| `/owner/99999999-9999-4999-8999-999999999999` | player2 | E | E | E | E | 404 -> `/owner/99999999-9999-4999-8999-999999999999` |
| `/owner/99999999-9999-4999-8999-999999999999` | admin | E | E | E | E | 404 -> `/owner/99999999-9999-4999-8999-999999999999` |
| `/owner/99999999-9999-4999-8999-999999999999` | owner | E | E | E | E | 404 -> `/owner/99999999-9999-4999-8999-999999999999` |
| `/admin` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fadmin` |
| `/admin` | player1 | P | P | P | P | 200 -> `/admin` |
| `/admin` | player2 | P | P | P | P | 200 -> `/admin` |
| `/admin` | admin | P | P | P | P | 200 -> `/admin` |
| `/admin` | owner | P | P | P | P | 200 -> `/admin` |
| `/admin/payments` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fadmin%2Fpayments` |
| `/admin/payments` | player1 | P | P | P | P | 200 -> `/admin/payments` |
| `/admin/payments` | player2 | P | P | P | P | 200 -> `/admin/payments` |
| `/admin/payments` | admin | P | P | P | P | 200 -> `/admin/payments` |
| `/admin/payments` | owner | P | P | P | P | 200 -> `/admin/payments` |
| `/admin/reports` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fadmin%2Freports` |
| `/admin/reports` | player1 | P | P | P | P | 200 -> `/admin/reports` |
| `/admin/reports` | player2 | P | P | P | P | 200 -> `/admin/reports` |
| `/admin/reports` | admin | P | P | P | P | 200 -> `/admin/reports` |
| `/admin/reports` | owner | P | P | P | P | 200 -> `/admin/reports` |
| `/admin/courts` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fadmin%2Fcourts` |
| `/admin/courts` | player1 | P | P | P | P | 200 -> `/admin/courts` |
| `/admin/courts` | player2 | P | P | P | P | 200 -> `/admin/courts` |
| `/admin/courts` | admin | P | P | P | P | 200 -> `/admin/courts` |
| `/admin/courts` | owner | P | P | P | P | 200 -> `/admin/courts` |
| `/admin/courts/new` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fadmin%2Fcourts%2Fnew` |
| `/admin/courts/new` | player1 | P | P | P | P | 200 -> `/admin/courts/new` |
| `/admin/courts/new` | player2 | P | P | P | P | 200 -> `/admin/courts/new` |
| `/admin/courts/new` | admin | P | P | P | P | 200 -> `/admin/courts/new` |
| `/admin/courts/new` | owner | P | P | P | P | 200 -> `/admin/courts/new` |
| `/admin/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fadmin%2Fcourts%2F57ed145a-87f2-47ba-823d-ab` |
| `/admin/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | player1 | P | P | P | P | 200 -> `/admin/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` |
| `/admin/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | player2 | P | P | P | P | 200 -> `/admin/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` |
| `/admin/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | admin | P | P | P | P | 200 -> `/admin/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` |
| `/admin/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` | owner | P | P | P | P | 200 -> `/admin/courts/57ed145a-87f2-47ba-823d-ab632f3f097a` |
| `/admin/court-submissions` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fadmin%2Fcourt-submissions` |
| `/admin/court-submissions` | player1 | P | P | P | P | 200 -> `/admin/court-submissions` |
| `/admin/court-submissions` | player2 | P | P | P | P | 200 -> `/admin/court-submissions` |
| `/admin/court-submissions` | admin | F W-3 | F W-3 | F W-3 | F W-3 | 200 -> `/admin/court-submissions` |
| `/admin/court-submissions` | owner | P | P | P | P | 200 -> `/admin/court-submissions` |
| `/dev/ui` | anon | E | E | E | E | 404 -> `/dev/ui` |
| `/dev/ui` | player1 | E | E | E | E | 404 -> `/dev/ui` |
| `/dev/ui` | player2 | E | E | E | E | 404 -> `/dev/ui` |
| `/dev/ui` | admin | E | E | E | E | 404 -> `/dev/ui` |
| `/dev/ui` | owner | E | E | E | E | 404 -> `/dev/ui` |
| `/this-page-does-not-exist` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fthis-page-does-not-exist` |
| `/this-page-does-not-exist` | player1 | E | E | E | E | 404 -> `/this-page-does-not-exist` |
| `/this-page-does-not-exist` | player2 | E | E | E | E | 404 -> `/this-page-does-not-exist` |
| `/this-page-does-not-exist` | admin | E | E | E | E | 404 -> `/this-page-does-not-exist` |
| `/this-page-does-not-exist` | owner | E | E | E | E | 404 -> `/this-page-does-not-exist` |
| `/posts/00131640-c4a3-4226-aabf-1c8aefd26457` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fposts%2F00131640-c4a3-4226-aabf-1c8aefd2645` |
| `/posts/00131640-c4a3-4226-aabf-1c8aefd26457` | player1 | E | E | E | E | 404 -> `/posts/00131640-c4a3-4226-aabf-1c8aefd26457` |
| `/posts/00131640-c4a3-4226-aabf-1c8aefd26457` | player2 | E | E | E | E | 404 -> `/posts/00131640-c4a3-4226-aabf-1c8aefd26457` |
| `/posts/00131640-c4a3-4226-aabf-1c8aefd26457` | admin | E | E | E | E | 404 -> `/posts/00131640-c4a3-4226-aabf-1c8aefd26457` |
| `/posts/00131640-c4a3-4226-aabf-1c8aefd26457` | owner | E | E | E | E | 404 -> `/posts/00131640-c4a3-4226-aabf-1c8aefd26457` |
| `/players/not-a-uuid` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fplayers%2Fnot-a-uuid` |
| `/players/not-a-uuid` | player1 | P | P | P | P | 200 -> `/players/not-a-uuid` |
| `/players/not-a-uuid` | player2 | P | P | P | P | 200 -> `/players/not-a-uuid` |
| `/players/not-a-uuid` | admin | P | P | P | P | 200 -> `/players/not-a-uuid` |
| `/players/not-a-uuid` | owner | P | P | P | P | 200 -> `/players/not-a-uuid` |
| `/sessions/99999999-9999-4999-8999-999999999999` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fsessions%2F99999999-9999-4999-8999-99999999` |
| `/sessions/99999999-9999-4999-8999-999999999999` | player1 | P | P | P | P | 200 -> `/sessions/99999999-9999-4999-8999-999999999999` |
| `/sessions/99999999-9999-4999-8999-999999999999` | player2 | P | P | P | P | 200 -> `/sessions/99999999-9999-4999-8999-999999999999` |
| `/sessions/99999999-9999-4999-8999-999999999999` | admin | P | P | P | P | 200 -> `/sessions/99999999-9999-4999-8999-999999999999` |
| `/sessions/99999999-9999-4999-8999-999999999999` | owner | P | P | P | P | 200 -> `/sessions/99999999-9999-4999-8999-999999999999` |
| `/clubs/99999999-9999-4999-8999-999999999999` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fclubs%2F99999999-9999-4999-8999-99999999999` |
| `/clubs/99999999-9999-4999-8999-999999999999` | player1 | P | P | P | P | 200 -> `/clubs/99999999-9999-4999-8999-999999999999` |
| `/clubs/99999999-9999-4999-8999-999999999999` | player2 | P | P | P | P | 200 -> `/clubs/99999999-9999-4999-8999-999999999999` |
| `/clubs/99999999-9999-4999-8999-999999999999` | admin | P | P | P | P | 200 -> `/clubs/99999999-9999-4999-8999-999999999999` |
| `/clubs/99999999-9999-4999-8999-999999999999` | owner | P | P | P | P | 200 -> `/clubs/99999999-9999-4999-8999-999999999999` |
| `/courts/99999999-9999-4999-8999-999999999999` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fcourts%2F99999999-9999-4999-8999-9999999999` |
| `/courts/99999999-9999-4999-8999-999999999999` | player1 | P | P | P | P | 200 -> `/courts/99999999-9999-4999-8999-999999999999` |
| `/courts/99999999-9999-4999-8999-999999999999` | player2 | P | P | P | P | 200 -> `/courts/99999999-9999-4999-8999-999999999999` |
| `/courts/99999999-9999-4999-8999-999999999999` | admin | P | P | P | P | 200 -> `/courts/99999999-9999-4999-8999-999999999999` |
| `/courts/99999999-9999-4999-8999-999999999999` | owner | P | P | P | P | 200 -> `/courts/99999999-9999-4999-8999-999999999999` |
| `/tournaments/99999999-9999-4999-8999-999999999999` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Ftournaments%2F99999999-9999-4999-8999-99999` |
| `/tournaments/99999999-9999-4999-8999-999999999999` | player1 | P | P | P | P | 200 -> `/tournaments/99999999-9999-4999-8999-999999999999` |
| `/tournaments/99999999-9999-4999-8999-999999999999` | player2 | P | P | P | P | 200 -> `/tournaments/99999999-9999-4999-8999-999999999999` |
| `/tournaments/99999999-9999-4999-8999-999999999999` | admin | P | P | P | P | 200 -> `/tournaments/99999999-9999-4999-8999-999999999999` |
| `/tournaments/99999999-9999-4999-8999-999999999999` | owner | P | P | P | P | 200 -> `/tournaments/99999999-9999-4999-8999-999999999999` |
| `/messages/99999999-9999-4999-8999-999999999999` | anon | P | P | P | P | 200 -> `/sign-in?next=%2Fmessages%2F99999999-9999-4999-8999-99999999` |
| `/messages/99999999-9999-4999-8999-999999999999` | player1 | F W-2 | F W-2 | F W-2 | F W-2 | 200 -> `/messages/99999999-9999-4999-8999-999999999999` |
| `/messages/99999999-9999-4999-8999-999999999999` | player2 | F W-2 | F W-2 | F W-2 | F W-2 | 200 -> `/messages/99999999-9999-4999-8999-999999999999` |
| `/messages/99999999-9999-4999-8999-999999999999` | admin | F W-2 | F W-2 | F W-2 | F W-2 | 200 -> `/messages/99999999-9999-4999-8999-999999999999` |
| `/messages/99999999-9999-4999-8999-999999999999` | owner | F W-2 | F W-2 | F W-2 | F W-2 | 200 -> `/messages/99999999-9999-4999-8999-999999999999` |
