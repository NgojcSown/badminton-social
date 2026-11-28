# Tournaments (R2, ITA-33)

Migration `supabase/migrations/20261128001200_tournaments.sql`, client code `packages/core/src/tournaments.ts` and
`tournament-bracket.ts`, UI `apps/web/components/tournaments/*` and `apps/mobile/app/(tabs)/tournaments.tsx`,
`apps/mobile/app/tournament/[id].tsx`. Strings: `packages/i18n/src/locales/*/tournaments.ts` (+ `clubs:notif.tournament_*`).

## Data model

- `tournaments`: organiser (user, optional club whose admins can also manage), city/district, optional court, dates, format
  (`singles`/`doubles`/`mixed`), `bracket_type` (`groups_knockout`/`single_elimination`), level range, `max_entries`,
  `advance_per_group`, status `draft` → `registration_open` → `in_progress` → `finished`, `champion_entry_id`.
- `tournament_entries`: one per player or pair. Status `invited` (partner must accept) → `pending` (organiser reviews) →
  `approved` | `rejected` | `withdrawn`. `seed` and `group_no` are set when the bracket is generated.
- `tournament_matches`: only real matches (byes never exist as rows). `entry_a/b` are filled directly or later from
  `src_a/src_b = {group, rank}` once the group stage ends; `next_match_id/next_slot` link winners forward.
  Status `waiting` → `scheduled` → `awaiting_confirmation` → `confirmed`, or `disputed`.
- `tournament_match_games`: scores per game (1-3).
- Confirmed matches are also inserted into `session_matches` (+ `match_players`, `match_games`; `session_id` is null and
  `tournament_match_id` set), so `rating_input_matches` (the R2 ratings input) includes them.

All writes are security-definer RPCs; clients only have SELECT (RLS). Drafts are visible to the organiser only. Pending
entries are visible to the entry's players and the organiser; approved entries to everyone who can see the tournament.

## Bracket generation

`generateBracket(entries, type, advance)` (pure, `tournament-bracket.ts`, unit tested for 5, 8, 12, 16 entries) returns a
plan that `generate_tournament_bracket` validates (entries must equal the approved set) and stores.

- Seeding: rating (when present), then level (average of the pair), then registration time.
- Single elimination: standard seeding order (1 v n, 2 v n-1, …); seeds above the entry count are byes, so the top seeds
  skip round 1. `n - 1` matches.
- Groups + knockout: `ceil(n/4)` groups (min 2), snake seeding, round-robin per group, top `advance_per_group` (2) of
  each group qualify. Qualifier seeding: group winners first, then runners-up, choosing the order with the fewest
  same-group first-round pairs; non-power-of-2 qualifier counts get byes for the top seeds (12 entries: 3 groups, 6
  qualifiers, 2 byes).
- Group ranking: wins, game difference, point difference, seed.

## Scores

Best of 3 to 21 (win by 2, cap 30; same rule as `valid_badminton_game`): 2 or 3 games, decided, no game after 2 wins.
Either player of either team enters the score; the _other_ team confirms or disputes. The entering player may correct it
until the opponent responds. A dispute goes to the organiser (`resolve_tournament_dispute` sets the final score).
Confirming finalizes: winner recorded, written to match results, advanced to the next match (or group qualifiers filled in
when the last group match is confirmed), champion set and tournament finished after the final.

## Notifications

`session_reminder` type with `data.event` (rendered from `clubs:notif.tournament_*`): registered, partner invite/declined,
withdrawn, approved/rejected, started, scheduled, next match ready, score to confirm, disputed, dispute resolved, finished.

## Limitations

- Mixed doubles does not check gender (no gender field on profiles).
- Ratings: seeding uses level until the R2 ratings exist; `seedEntries` already accepts `rating`.
- Bracket cannot be regenerated after start; no third-place match; no walkovers/forfeits.
- Tournament creation/editing and dispute resolution/scheduling are web-only; mobile does not create tournaments.
- Time slots are not checked for court clashes.
