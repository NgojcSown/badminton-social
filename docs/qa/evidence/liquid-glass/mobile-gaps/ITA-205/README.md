# ITA-307 board captures for the ITA-205 detail fixes

These were captured by the board on 2026-12-01 between 00:38 and 00:50 local.

- **Device:** iPhone 17 simulator, Expo Go.
- **Build:** Metro on port 8081, serving the main working tree at `4326e8a`.
- **Account:** `player2@test.local`. The language was switched with the in-app switch for the vi captures and set back to en afterwards.
- **Images:** full resolution, 1206×2622.

## Coverage

| Checklist item | Files |
| --- | --- |
| Notifications: outline "Mark all as read" with a check icon, system rows with the bell icon, titles wrapping to two lines | `notifications-{en,vi}-{light,dark}` |
| Messages: search field | `messages-{en,vi}-light`, `messages-vi-dark` |
| Messages: query matching a name | `messages-search-name-en-light`, `messages-search-name-vi-dark` |
| Messages: query matching only the last message | `messages-search-body-en-light`, `messages-search-body-vi-dark` |
| Messages: no match | `messages-search-nomatch-{en-light,en-dark,vi-dark}` |
| Messages: tinted unread row | `messages-unread-{en,vi}-{light,dark}` |
| Profile menu: outlined danger "Delete account" | `profile-menu-{en,vi}-{light,dark}` |
| Delete account tap | `delete-account-tap-en-dark` |
| Player profile: 44 pt bordered "⋯" button | `player-menu-button-{en,vi}-{light,dark}` |
| Profile edit: district chips wrapping | `profile-districts-vi-{light,dark}`, `profile-districts-en-light` |

## Delete account tap

Tapping "Delete account" closed the menu and opened a confirmation alert. Its title is "Delete account" and its message is "This permanently deletes your profile, content and photos. This cannot be undone." It offers "Permanently delete account" (red) and "Cancel". The board tapped Cancel, which returned to Profile with the menu closed. No account was deleted.

## Notes

- **Test messages:** to show an unread row, the board inserted one message into player2's conversations: first from Đặng Ngọc Lan (en captures), then from Player One (vi captures, after the reset described below). Both test messages were deleted afterwards.
- **Shared DB reset:** at ~00:44 an agent run reset the shared local DB (`supabase db reset`), which signed the simulator out. The board signed in again and finished the captures. The en captures were taken before the reset and the vi captures after it, so the two sets show different conversations.
- **Not captured:** messages search in vi light and en dark (the other languages and modes cover it), and the district chips in en dark.
- **For the Designer (seen while capturing):**
  - The district picker lists about 50 chips, one per line in en. In vi, the shorter names sit two to a row.
  - The privacy option "Chỉ thành viên: phải đăng nhập mới xem được" wraps to two lines inside its chip.
