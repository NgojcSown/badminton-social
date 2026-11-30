# ITA-283 (LG-10) collapsed feed composer: captures (ITA-295)

- **Device:** iPhone 17 simulator (iOS 26.2), Expo Go, Metro on 8081 serving the main working tree, light appearance.
- **Account:** `player2@test.local` (Player Two), Feed tab, Following.
- **Sizes:** `content_size large` (default) and `accessibility-extra-extra-extra-large` (AX5).
- **Driver:** `axe` + `simctl` (`docs/qa/liquid-glass-scripts/sim.sh`); the app was relaunched before every tap check so the composer starts collapsed.

| File | What it shows |
| --- | --- |
| `feed-composer-{en,vi}-default.png` | One row: avatar, one-line prompt (truncated with "…", as designed), Post / Đăng bài |
| `feed-composer-{en,vi}-ax5.png` | Stacked: avatar + wrapped prompt, Post full width underneath; no "S…" |
| `feed-composer-en-ax5-before-fix.png` | 78b5d10 as committed: the stacked prompt kept `rounded-full`, so the tall box became an ellipse and the text ran over its border (fixed in ITA-295: `rounded-md py-2` when stacked) |
| `editor-open-from-prompt-*.png` | After tapping the prompt: the full editor (text field, Add photos, Post, 0/2000) is open |
| `editor-open-from-post-*.png` | After tapping Post on the collapsed composer: the editor is open |

## Tap checks (accessibility tree after the tap)

| Locale / size | Tap prompt | Tap Post |
| --- | --- | --- |
| en default | editor open | editor open |
| en AX5 | editor open | editor open |
| vi default | editor open | editor open |
| vi AX5 | editor open | editor open |

## Note

At AX5 in en, "community…" is wider than the 268 pt prompt text column, so iOS breaks the word ("communit / y…"). The prompt is readable and not clipped; vi wraps on word boundaries. Giving the prompt the full card width would need a different stacked layout than the one agreed for LG-10.
