-- ITA-72: ratings are readable only through the privacy-aware RPCs (rating_leaderboard, player_rating_summary,
-- player_rated_matches, player_rating_history; all security definer, filtered via player_profiles).
-- Direct table reads leaked hidden/blocked players' ratings, so drop client SELECT. RLS stays enabled.
drop policy if exists player_ratings_select on public.player_ratings;
drop policy if exists rating_history_select on public.rating_history;
revoke select on public.player_ratings, public.rating_history from authenticated, anon;
