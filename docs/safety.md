# Notifications, moderation and account deletion (M5)

Local only: no push, no Sentry/PostHog. Notifications are in-app (Realtime inbox + badge).

- **Notifications**: `public.notifications` (RLS: owner read/mark-read/delete). Triggers for invites, reminders,
  comments, likes and messages call `public.create_notification(user, type, actor, data)`, which skips
  self-notifications, blocked pairs and types disabled in `notification_preferences`. Posts, comments and likes (see
  `docs/feed.md`) already call it; messages and sessions arrive later.
- **Block / report**: `user_blocks` (owner-managed), `reports` (any user can file; reporters see their own).
- **Moderation**: `/admin/reports` (web). All actions go through `public.moderate(...)`, which requires role
  `moderator`/`admin`, applies the action (`moderated_content`, warning notification, ban via
  `profiles.banned_at` + `auth.users.banned_until`) and writes `admin_actions`. Seeded: 3 open reports for
  `admin@test.local`. Content queries exclude `moderated_content` rows with status hidden/removed (posts and comments do; see `docs/feed.md`).
- **Account deletion**: Edge Function `delete-account` (needs `{"confirm":"DELETE"}`): removes the user's
  storage objects, then the auth user; profile, notifications, blocks and preferences cascade. Reports and the
  audit log keep their rows, unlinked from the user.

Tests: `supabase test db` (pgTAP `safety.test.sql`); integration (stack + `supabase functions serve` running):
`SUPABASE_INTEGRATION=1 pnpm --filter @bsn/core test`. The first Realtime subscription right after
`db reset` can be slow; the 2 s assertion is measured from SUBSCRIBED.
