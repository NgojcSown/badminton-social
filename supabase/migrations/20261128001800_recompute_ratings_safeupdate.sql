-- ITA-105 / R2-D1: PostgREST's authenticator role preloads the `safeupdate` extension, which rejects DELETE/UPDATE
-- without a WHERE clause even inside security-definer functions. recompute_ratings() ran two unqualified deletes, so
-- confirming any result through the API failed with 21000. Same body as 20261128001300, deletes now carry `where true`.
-- Audit: no other DELETE/UPDATE in supabase/migrations lacks a WHERE clause.
create or replace function public.recompute_ratings() returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  m record;
  disc text;
  winner text;
  n_a integer; n_b integer;
  ua uuid[]; ub uuid[];
  ra double precision; da double precision; rb double precision; db double precision;
  u uuid; cur public.player_ratings; nw record; processed integer := 0;
  rating_a double precision[]; rd_a double precision[]; rating_b double precision[]; rd_b double precision[];
begin
  perform pg_advisory_xact_lock(hashtext('recompute_ratings'));
  delete from public.rating_history where true;
  delete from public.player_ratings where true;
  for m in
    select sm.id, sm.resolved_at,
      coalesce((select count(*) from public.match_games g where g.match_id = sm.id and g.score_a > g.score_b), 0) as wa,
      coalesce((select count(*) from public.match_games g where g.match_id = sm.id and g.score_b > g.score_a), 0) as wb
    from public.session_matches sm
    where sm.status = 'confirmed' and sm.resolved_at is not null
    order by sm.resolved_at, sm.id
  loop
    select coalesce(array_agg(user_id order by user_id) filter (where side = 'a'), '{}'),
           coalesce(array_agg(user_id order by user_id) filter (where side = 'b'), '{}')
      into ua, ub from public.match_players where match_id = m.id;
    n_a := cardinality(ua); n_b := cardinality(ub);
    -- only complete 1v1 / 2v2 results with a decided winner are rated
    continue when n_a <> n_b or n_a not in (1, 2) or m.wa = m.wb;
    disc := case when n_a = 1 then 'singles' else 'doubles' end;
    -- make sure every participant has a row (initial 1500 / 350 / 0.06)
    insert into public.player_ratings (user_id, discipline, rating, rd, volatility)
    select x, disc, 1500, 350, 0.06 from unnest(ua || ub) x on conflict do nothing;
    select avg(rating), avg(rd) into ra, da from public.player_ratings where discipline = disc and user_id = any (ua);
    select avg(rating), avg(rd) into rb, db from public.player_ratings where discipline = disc and user_id = any (ub);
    for u in select unnest(ua || ub) loop
      select * into cur from public.player_ratings where user_id = u and discipline = disc;
      if u = any (ua) then
        select * into nw from public.glicko2_update(cur.rating, cur.rd, cur.volatility, array[rb], array[db],
          array[case when m.wa > m.wb then 1.0 else 0.0 end]);
      else
        select * into nw from public.glicko2_update(cur.rating, cur.rd, cur.volatility, array[ra], array[da],
          array[case when m.wb > m.wa then 1.0 else 0.0 end]);
      end if;
      winner := case when (u = any (ua)) = (m.wa > m.wb) then 'w' else 'l' end;
      -- history first (needs the pre-update rating for delta), then the new state
      insert into public.rating_history (user_id, discipline, match_id, played_at, rating, rd, volatility, delta, won)
      values (u, disc, m.id, m.resolved_at, nw.new_rating, nw.new_rd, nw.new_vol, nw.new_rating - cur.rating, winner = 'w');
      update public.player_ratings
      set rating = nw.new_rating, rd = nw.new_rd, volatility = nw.new_vol,
          matches_played = matches_played + 1, wins = wins + case when winner = 'w' then 1 else 0 end,
          last_match_at = m.resolved_at
      where user_id = u and discipline = disc;
    end loop;
    processed := processed + 1;
  end loop;
  return processed;
end;
$$;
revoke all on function public.recompute_ratings() from public, anon, authenticated;
