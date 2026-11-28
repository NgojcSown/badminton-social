Test user d1fix454@test.local (local Supabase only). Screenshots: step2-after-confirm-deeplink.png, step3-restart-with-stored-session.png

## D4 (ITA-43), iPhone 17 simulator, Expo Go 58.0.7, player1@test.local
- `d4-post-photo.png`: post with photo published; storage object `post-images/<uid>/<uuid>.jpg` created.
- `d4-review-photo.png`: review form with photo submitted; storage object `review-photos/<uid>/<uuid>.jpg` created.
- Chat image: picker upload succeeded (`chat-media/<conv>/<uuid>.jpg` created), but the message row is not inserted: `createOutbox(AsyncStorage, ...)` fails because `@react-native-async-storage/async-storage@3.1.1` has no native module in Expo Go (`AsyncStorageError: Native module is null`, same root cause as D6/ITA-46; Expo SDK 58 expects 2.2.0). Text send fails for the same reason. `d4-chat-image-picked-no-send.png` shows the thread without the new message.
- Avatar upload (`uploadAvatar`) never used `randomUUID`, so D4 does not affect it.

## D6 (ITA-46), iPhone 17 simulator, Expo Go, sign-in screen switcher
AsyncStorage pinned to 2.2.0 (the Expo SDK 58 / Expo Go bundled version; was 3.1.1). `setAppLocale` now catches storage errors so the switch always applies.
`d6-1-initial.png` (en) → `d6-2-after-tap-vi.png` (tap Tiếng Việt, immediate) → `d6-3-restart-after-vi.png` (app killed and reopened, still vi) → `d6-4-after-tap-en.png` (tap English) → `d6-5-restart-after-en.png` (restart, still en). Taps driven with AXe.
