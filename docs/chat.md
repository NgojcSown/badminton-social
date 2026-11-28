# Chat 1-1 (R1/M5, ITA-28)

Text + image messages between two players. Web: `/messages`, `/messages/[id]` (`components/chat/*`).
Mobile: Messages tab + `chat/[id]`. Shared API: `packages/core/src/chat.ts`. Migration: `*_chat.sql`.

## Data model

- `conversations(user_a < user_b, a_read_seq, b_read_seq, last_message_at)`: one row per pair. `start_conversation(other)`
  is get-or-create (fails with `P0403` if either side blocked the other and no conversation exists yet).
- `messages(seq identity, conversation_id, sender_id, body ≤ 2000, image_path, client_id)`. `seq` is the order key.
  `send_message` locks the conversation row, so `seq` order equals commit order inside a conversation.
- Clients have SELECT only. Every write goes through RPCs: `start_conversation`, `send_message`,
  `mark_conversation_read`, `report_conversation`. Reads: `list_conversations()` (with unread count and the other side's
  read position) and `unread_message_total()`.

## Rules enforced in `send_message`

- Caller must be a member and not banned. Recipient not banned.
- Block (either direction) → `P0403`; the UI shows `chat:error.blocked` (vi/en) for both sides.
- Rate limit 30 messages / rolling minute → `P0429`.
- Idempotent on `(sender_id, client_id)`: a retry returns the stored row, never a duplicate.
- An image must be an existing `chat-media` object owned by the sender inside `<conversation id>/`.

## Images

Private bucket `chat-media` (5 MB, jpeg/png/webp; clients resize to ≤ 1600 px JPEG). Object names are
`<conversation id>/<uuid>.jpg`. Storage RLS: only the two members can SELECT or upload (upload also refused once blocked);
nobody else can create a signed URL. Clients render images with 1-hour signed URLs.

## Realtime, order, offline

- `messages` and `conversations` are in the `supabase_realtime` publication; Realtime applies the table RLS, so only
  members receive rows. The thread subscribes to message INSERTs and to the conversation UPDATE (read receipts).
- The client merges by id and sorts by `seq` (`mergeMessages`), so realtime + fetch overlap never duplicates or reorders.
- Offline: sends go through a persistent outbox (`createOutbox`; web `localStorage`, mobile AsyncStorage). A transient
  failure keeps the message queued (shown dimmed, "will retry") and stops the flush so later messages never overtake it.
  On (re)connect, app foregrounding or the browser `online` event the client fetches everything after its last `seq`
  and flushes the outbox. Permanent refusals (blocked/invalid) drop the message and show the error. Images need a
  connection to upload first; only text is queued offline.

## Read state and unread counts

Read position is server-side (`*_read_seq`), so the badge is correct on every device: opening a thread calls
`mark_conversation_read`, the other device's badge refreshes through the inbox subscription. Sending also advances the
sender's own position. The header badge (web) and the inbox rows use `unreadLabel` (99+). `mark_conversation_read` also
clears the related `message` notification (one unread notification per conversation, not per message).

## Block, report, moderation

Block uses the existing `user_blocks`; existing history stays readable, sending fails both ways. `report_conversation`
files a `reports` row (`target_type = 'conversation'`). While a report is open, moderators can read that conversation and
its media (`can_read_conversation`); the queue offers dismiss / warn / ban for it (individual messages can still be hidden
with `moderate('hide_content', target_type => 'message')`).

## Retention

Messages are kept 365 days (`purge_old_messages`, nightly via pg_cron at 03:17), except in conversations with an open
report. Deleting an account cascades its conversations and messages, and its `chat-media` objects are removed by the
`delete-account` function (they are owned by the user). **Gap:** storage objects cannot be deleted from SQL, so purged
messages' image paths are queued in `chat_media_purge_queue`; a service-role job that drains the queue through the Storage
API still has to be written (follow-up). Until then purged images remain in the bucket (unreachable from the app).
