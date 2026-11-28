# ITA-28 Chat 1-1: QC evidence

Run date: 2026-11-28, local stack. `pnpm` cannot start in this sandbox (corepack), so checks ran per package with `npx`.

## Automated

| Check                                                           | Result                                                                                                                                                 |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `supabase db reset` + `supabase test db` (11 files, 273 tests)  | pass; `chat.test.sql` 31/31                                                                                                                            |
| `prettier --check .`, `eslint` (core, i18n, web, mobile), `tsc` | pass                                                                                                                                                   |
| `vitest`: core 69 (incl. `chat.test.ts`), i18n 12, web 35       | pass                                                                                                                                                   |
| `next build` (web)                                              | pass                                                                                                                                                   |
| `db-types.mjs --check`                                          | reports stale: the committed file is prettier-formatted, the script compares raw generator output (pre-existing; types were regenerated and formatted) |

## Acceptance criteria

1. **Exchange < 1 s, order preserved, offline delivered on reconnect.** Order: pgTAP (`seq` order), `mergeMessages` unit test. Idempotent retry: pgTAP (same `client_id` returns the stored row, no duplicate). Offline: outbox unit tests (queued while offline, flushed in order, transient failure stops the flush, permanent refusal dropped). **Not verified:** the < 1 s latency over Realtime and a live web + mobile exchange (no browser/device run in this session).
2. **RLS: only the two members read a conversation or its media.** pgTAP: stranger sees 0 messages/conversations, cannot send, cannot mark read, cannot see the `chat-media` object or upload into the folder; bucket is private; image path without an uploaded object is rejected. **Not verified:** a real signed-URL request over HTTP (the policy that gates `createSignedUrl` is tested at SQL level).
3. **Block fails both sides with a translated message.** pgTAP: blocker and blocked both get `P0403`. The UI maps it to `chat:error.blocked` (vi/en). Rate limit (`P0429` on the 31st message/minute) also in pgTAP.
4. **Unread badge correct after read on another device.** pgTAP: recipient unread 2, `mark_conversation_read` -> 0, sender sees the read receipt position, sending creates no unread for the sender. Read state is server-side, so it holds across devices.

## Pending manual check (web + mobile)

1. Sign in as player1 (web) and player2 (mobile/second browser); open `/messages`, exchange messages, expect delivery well under 1 s.
2. Turn the network off on one side, send 2 messages (shown dimmed "will retry"), turn it back on: both arrive once, in order.
3. Attach a JPG/PNG/WebP < 5 MB: it renders for both; a GIF or > 5 MB file shows the translated error.
4. Block from player1: both sides get the "one of you has blocked the other" error on send.
5. Leave a message unread on device A, read it on device B: the header badge on A clears.
6. Report a conversation, sign in as admin: the report appears in the queue as "Conversation".

## Known gaps

- Purged messages' image paths are queued in `chat_media_purge_queue`; the service-role job that removes the files is not written.
- Images need a connection to upload; only text is queued offline.
