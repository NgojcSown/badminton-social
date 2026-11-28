Test user d1fix454@test.local (local Supabase only). Screenshots: step2-after-confirm-deeplink.png, step3-restart-with-stored-session.png

## D4 (ITA-43), iPhone 17 simulator, Expo Go 58.0.7, player1@test.local
- `d4-post-photo.png`: post with photo published; storage object `post-images/<uid>/<uuid>.jpg` created.
- `d4-review-photo.png`: review form with photo submitted; storage object `review-photos/<uid>/<uuid>.jpg` created.
- Chat text and image send (re-run after ITA-46 landed AsyncStorage 2.2.0): `d4-chat-text-typed.png`, `d4-chat-text-sent.png` (message in thread, "Đã gửi"), `d4-chat-image-sent.png` (image message in thread). DB rows: `messages` 'D4 text send check 1' (08:31:34) and an image row with `image_path` `<conv>/<uuid>.jpg` (08:31:57). Metro log: 0 TypeError/ReferenceError/AsyncStorageError.
- Found while re-running: the composer sat behind the iOS keyboard (KeyboardAvoidingView mis-measured under the stack header), so Send could not be tapped. `app/chat/[id].tsx` now pads by the real keyboard height; `d4-chat-text-typed.png` shows the composer above the keyboard.
- Avatar upload (`uploadAvatar`) never used `randomUUID`, so D4 does not affect it.

## D6 (ITA-46), iPhone 17 simulator, Expo Go, sign-in screen switcher
AsyncStorage pinned to 2.2.0 (the Expo SDK 58 / Expo Go bundled version; was 3.1.1). `setAppLocale` now catches storage errors so the switch always applies.
`d6-1-initial.png` (en) → `d6-2-after-tap-vi.png` (tap Tiếng Việt, immediate) → `d6-3-restart-after-vi.png` (app killed and reopened, still vi) → `d6-4-after-tap-en.png` (tap English) → `d6-5-restart-after-en.png` (restart, still en). Taps driven with AXe.
