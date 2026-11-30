# ITA-134 mobile feed / notifications / messages / chat (Liquid Glass)

Status: code done, simulator screenshots **pending manual check** (not driven in this run).

Board steps (Expo Go, `pnpm --filter mobile start --port 8082`):
1. Feed in vi/en, light/dark, and with Settings > Reduce transparency on; compare with
   `docs/req/05-design/liquid-glass/mockups/png/feed-{vi,en}-mobile{,-dark,-rt}.png`.
2. Same for Messages and Notifications (unread rows show the "Mới / New" chip).
3. Open a chat: composer bar is a glass strip; bubbles are solid (mine primary, theirs card).
4. Scroll to the end of each list: last row clears the tab bar. Tap the feed "+" FAB: list scrolls to the composer.
Save screenshots here as `<screen>-<lang>-<scheme>[-rt].png`.
