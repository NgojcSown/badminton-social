# ITA-312 (LG-12) / ITA-283 (LG-10) collapsed feed composer on the final layout: captures (ITA-315)

- **Code:** 0cc5862 (ITA-312). At accessibility sizes the prompt gets the full card width (2 lines at most, font scale capped at 2x), avatar and Post on the row below.
- **Device:** iPhone 17 simulator (iOS 26.2), Expo Go, Metro on 8081 serving the main working tree, light appearance.
- **Account:** `player2@test.local` (Player Two), Feed tab, Following. Language switched in Profile → Language.
- **Sizes:** `content_size large` (default) and `accessibility-extra-extra-extra-large` (AX5).
- **Driver:** `axe` + `simctl` (`docs/qa/liquid-glass-scripts/sim.sh`). Expo Go was relaunched before every tap check so the composer starts collapsed. A tap counts as "editor open" when `composer-body` (the text field) is in the accessibility tree after the tap.

| File | What it shows |
| --- | --- |
| `feed-composer-{en,vi}-default.png` | One row: avatar, one-line prompt (truncated with "…", as designed), Post / Đăng bài |
| `feed-composer-{en,vi}-ax5.png` | Prompt at full card width on 2 lines, word boundaries only ("…the badminton com…" / "…cộng đồng cầu lông…"); avatar + Post below. Card 238 pt tall |
| `editor-open-from-prompt-{en,vi}-{default,ax5}.png` | After tapping the prompt: the editor (text field, Add photos, 0/2000, Post) is open |
| `editor-open-from-post-{en,vi}-{default,ax5}.png` | After tapping Post on the collapsed composer: the editor is open |
| `{default,ax5}-feed-composer-en-dark.png` | ITA-312 captures on iPhone 16e, dark (from 0cc5862) |

## Frames (accessibility tree, pt)

| Locale / size | composer | prompt | Post |
| --- | --- | --- | --- |
| en default | 370 × 70 | 222 × 44 | 66 × 44 |
| en AX5 | 370 × 238 | 344 × 114 | 146 × 86 |
| vi default | 370 × 70 | 189 × 44 | 99 × 44 |
| vi AX5 | 370 × 238 | 344 × 114 | 258 × 86 |

## Tap checks

| Locale / size | Tap prompt | Tap Post |
| --- | --- | --- |
| en default | editor open | editor open |
| en AX5 | editor open | editor open |
| vi default | editor open | editor open |
| vi AX5 | editor open | editor open |

LG-10-V3 (ITA-306): the AX5 prompt no longer breaks "communit / y…" mid-word. The composer card is 238 of 874 pt (~27% of the screen height; it was ~60% on e0abb16).
