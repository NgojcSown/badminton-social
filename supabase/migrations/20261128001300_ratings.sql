-- R2 Rankings (ITA-34): Glicko-2 ratings from CONFIRMED match results only (session matches + tournament matches, both
-- surface through rating_input_matches). The recompute is a full replay in (confirmed_at, match id) order, one rating period
-- per match, so it is deterministic and idempotent: running it again from scratch gives identical numbers.
-- Singles and doubles are rated separately. Doubles: every player is updated against the opposing team's average
-- rating / RD (their own rating / RD / volatility are their own), so the team average is split back per player.
-- Writes are only possible through recompute_ratings() (security definer; triggers + `pnpm ratings:recompute`).
-- The pure TS engine in packages/core (glicko2.ts) is the reference implementation; both reproduce Glickman's example.

create table public.player_ratings (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  discipline     text not null check (discipline in ('singles', 'doubles')),
  rating         double precision not null,
  rd             double precision not null,
  volatility     double precision not null,
  matches_played integer not null default 0,
  wins           integer not null default 0,
  last_match_at  timestamptz,
  primary key (user_id, discipline)
);
create index player_ratings_rank_idx on public.player_ratings (discipline, rating desc);

create table public.rating_history (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  discipline text not null check (discipline in ('singles', 'doubles')),
  match_id   uuid not null references public.session_matches (id) on delete cascade,
  played_at  timestamptz not null,
  rating     double precision not null,
  rd         double precision not null,
  volatility double precision not null,
  delta      double precision not null,
  won        boolean not null,
  primary key (user_id, discipline, match_id)
);
create index rating_history_user_idx on public.rating_history (user_id, discipline, played_at desc);

alter table public.player_ratings enable row level security;
alter table public.rating_history enable row level security;
create policy player_ratings_select on public.player_ratings for select to authenticated using (true);
create policy rating_history_select on public.rating_history for select to authenticated using (true);
revoke all on public.player_ratings, public.rating_history from public, anon, authenticated;
grant select on public.player_ratings, public.rating_history to authenticated;

create or replace function public.rating_min_matches() returns integer
language sql immutable parallel safe as $$ select 5 $$;

-- ===== Glicko-2 core (Glickman, 2013): one rating period against the given opponents =====
create or replace function public.glicko2_update(
  p_rating double precision, p_rd double precision, p_vol double precision,
  p_opp_rating double precision[], p_opp_rd double precision[], p_score double precision[],
  p_tau double precision default 0.5
) returns table (new_rating double precision, new_rd double precision, new_vol double precision)
language plpgsql immutable parallel safe set search_path = ''
as $$
declare
  scale constant double precision := 173.7178;
  mu double precision := (p_rating - 1500) / scale;
  phi double precision := p_rd / scale;
  n integer := coalesce(cardinality(p_opp_rating), 0);
  v_inv double precision := 0;
  s double precision := 0;
  v double precision; delta double precision;
  a double precision := ln(p_vol * p_vol);
  big_a double precision; big_b double precision; fa double precision; fb double precision; fc double precision; big_c double precision;
  k integer := 1; i integer; g double precision; e double precision; mj double precision;
  sigma double precision; phi_star double precision; phi_new double precision; mu_new double precision;
begin
  if n = 0 then
    return query select p_rating, least(sqrt(phi * phi + p_vol * p_vol) * scale, 350), p_vol;
    return;
  end if;
  for i in 1..n loop
    mj := (p_opp_rating[i] - 1500) / scale;
    g := 1 / sqrt(1 + 3 * power(p_opp_rd[i] / scale, 2) / power(pi(), 2));
    e := 1 / (1 + exp(-g * (mu - mj)));
    v_inv := v_inv + g * g * e * (1 - e);
    s := s + g * (p_score[i] - e);
  end loop;
  v := 1 / v_inv;
  delta := v * s;
  -- volatility: Illinois algorithm (step 5)
  big_a := a;
  if delta * delta > phi * phi + v then
    big_b := ln(delta * delta - phi * phi - v);
  else
    loop
      exit when (exp(a - k * p_tau) * (delta * delta - phi * phi - v - exp(a - k * p_tau)) / (2 * power(phi * phi + v + exp(a - k * p_tau), 2))
                 - (a - k * p_tau - a) / (p_tau * p_tau)) >= 0;
      k := k + 1;
    end loop;
    big_b := a - k * p_tau;
  end if;
  fa := exp(big_a) * (delta * delta - phi * phi - v - exp(big_a)) / (2 * power(phi * phi + v + exp(big_a), 2)) - (big_a - a) / (p_tau * p_tau);
  fb := exp(big_b) * (delta * delta - phi * phi - v - exp(big_b)) / (2 * power(phi * phi + v + exp(big_b), 2)) - (big_b - a) / (p_tau * p_tau);
  i := 0;
  while abs(big_b - big_a) > 0.000001 and i < 100 loop
    big_c := big_a + (big_a - big_b) * fa / (fb - fa);
    fc := exp(big_c) * (delta * delta - phi * phi - v - exp(big_c)) / (2 * power(phi * phi + v + exp(big_c), 2)) - (big_c - a) / (p_tau * p_tau);
    if fc * fb <= 0 then
      big_a := big_b; fa := fb;
    else
      fa := fa / 2;
    end if;
    big_b := big_c; fb := fc;
    i := i + 1;
  end loop;
  sigma := exp(big_a / 2);
  phi_star := sqrt(phi * phi + sigma * sigma);
  phi_new := 1 / sqrt(1 / (phi_star * phi_star) + 1 / v);
  mu_new := mu + phi_new * phi_new * s;
  return query select mu_new * scale + 1500, phi_new * scale, sigma;
end;
$$;
revoke all on function public.glicko2_update(double precision, double precision, double precision, double precision[], double precision[], double precision[], double precision) from public, anon, authenticated;

-- ===== full replay =====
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
  delete from public.rating_history;
  delete from public.player_ratings;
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

-- ===== triggers: any change to confirmed results refreshes the ratings =====
create or replace function public.ratings_refresh_trigger() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform public.recompute_ratings();
  return null;
end;
$$;
revoke all on function public.ratings_refresh_trigger() from public, anon, authenticated;

-- Games are written after the match row in every flow, so they are the "result is complete" signal for inserts.
create or replace function public.ratings_games_inserted() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from new_rows n join public.session_matches m on m.id = n.match_id where m.status = 'confirmed') then
    perform public.recompute_ratings();
  end if;
  return null;
end;
$$;
revoke all on function public.ratings_games_inserted() from public, anon, authenticated;
create trigger match_games_ratings after insert on public.match_games
  referencing new table as new_rows for each statement execute function public.ratings_games_inserted();

create or replace function public.ratings_match_changed() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if exists (select 1 from old_rows o join new_rows n on n.id = o.id
               where (o.status = 'confirmed' or n.status = 'confirmed') and o.status is distinct from n.status) then
      perform public.recompute_ratings();
    end if;
  elsif exists (select 1 from old_rows where status = 'confirmed') then
    perform public.recompute_ratings();
  end if;
  return null;
end;
$$;
revoke all on function public.ratings_match_changed() from public, anon, authenticated;
create trigger session_matches_ratings_update after update on public.session_matches
  referencing old table as old_rows new table as new_rows for each statement execute function public.ratings_match_changed();
create trigger session_matches_ratings_delete after delete on public.session_matches
  referencing old table as old_rows for each statement execute function public.ratings_match_changed();

-- ===== read API (security definer; visibility goes through player_profiles, the privacy-aware read model) =====
-- Ranked = at least rating_min_matches() confirmed matches in that discipline. Rank is dense-by-rating inside the
-- city (province) and the optional level band; hidden / blocked players are simply not listed.
create or replace function public.rating_leaderboard(
  p_province text, p_discipline text,
  p_level_min smallint default null, p_level_max smallint default null,
  p_limit integer default 50, p_offset integer default 0
) returns table (
  rank integer, user_id uuid, display_name text, avatar_path text, skill_level smallint,
  rating integer, rd integer, matches_played integer, wins integer, total_count integer
)
language sql stable security definer set search_path = ''
as $$
  with ranked as (
    select pr.user_id, pr.rating, pr.rd, pr.matches_played, pr.wins,
      rank() over (order by round(pr.rating) desc, pr.matches_played desc)::int as rnk
    from public.player_ratings pr
    join public.profiles p on p.id = pr.user_id
    where (select auth.uid()) is not null
      and pr.discipline = p_discipline and p.province_code = p_province and p.banned_at is null
      and pr.matches_played >= public.rating_min_matches()
      and (p_level_min is null or p.skill_level >= p_level_min)
      and (p_level_max is null or p.skill_level <= p_level_max)
  )
  select r.rnk, r.user_id, pp.display_name, pp.avatar_path, pp.skill_level,
    round(r.rating)::int, round(r.rd)::int, r.matches_played, r.wins, (select count(*)::int from ranked)
  from ranked r join public.player_profiles pp on pp.id = r.user_id
  order by r.rnk, pp.display_name, r.user_id
  limit greatest(least(coalesce(p_limit, 50), 100), 1) offset greatest(coalesce(p_offset, 0), 0);
$$;

-- One row per discipline the player has rated matches in. city_rank is null while provisional.
create or replace function public.player_rating_summary(p_user uuid)
returns table (
  discipline text, rating integer, rd integer, matches_played integer, wins integer,
  is_provisional boolean, city_rank integer, city_total integer
)
language sql stable security definer set search_path = ''
as $$
  with me as (
    select pr.*, p.province_code from public.player_ratings pr join public.profiles p on p.id = pr.user_id
    where pr.user_id = p_user and (select auth.uid()) is not null
      and exists (select 1 from public.player_profiles pp where pp.id = p_user)
  ),
  field as (
    select me.discipline, pr.user_id, pr.rating, pr.matches_played
    from me
    join public.player_ratings pr on pr.discipline = me.discipline
    join public.profiles p on p.id = pr.user_id and p.province_code is not distinct from me.province_code and p.banned_at is null
    where pr.matches_played >= public.rating_min_matches()
  )
  select me.discipline, round(me.rating)::int, round(me.rd)::int, me.matches_played, me.wins,
    me.matches_played < public.rating_min_matches(),
    case when me.matches_played >= public.rating_min_matches() then
      (select 1 + count(*)::int from field f where f.discipline = me.discipline and round(f.rating) > round(me.rating)) end,
    (select count(*)::int from field f where f.discipline = me.discipline)
  from me
  order by me.discipline desc;
$$;

create or replace function public.player_rated_matches(p_user uuid, p_limit integer default 10)
returns table (
  match_id uuid, discipline text, played_at timestamptz, won boolean, rating_after integer, delta integer,
  score text, partner_name text, opponent_names text[]
)
language sql stable security definer set search_path = ''
as $$
  select h.match_id, h.discipline, h.played_at, h.won, round(h.rating)::int, round(h.delta)::int,
    (select string_agg(g.score_a || '-' || g.score_b, ' ' order by g.game_no) from public.match_games g where g.match_id = h.match_id),
    (select pp.display_name from public.match_players mp left join public.player_profiles pp on pp.id = mp.user_id
       where mp.match_id = h.match_id and mp.user_id <> p_user and mp.side = me.side and h.discipline = 'doubles' limit 1),
    coalesce((select array_agg(coalesce(pp.display_name, '?') order by mp.user_id) from public.match_players mp
       left join public.player_profiles pp on pp.id = mp.user_id
       where mp.match_id = h.match_id and mp.side <> me.side), '{}')
  from public.rating_history h
  join public.match_players me on me.match_id = h.match_id and me.user_id = h.user_id
  where h.user_id = p_user and (select auth.uid()) is not null
    and exists (select 1 from public.player_profiles pp where pp.id = p_user)
  order by h.played_at desc, h.match_id
  limit greatest(least(coalesce(p_limit, 10), 50), 1);
$$;

-- Points for the small rating chart on the profile (oldest first).
create or replace function public.player_rating_history(p_user uuid, p_discipline text, p_limit integer default 30)
returns table (played_at timestamptz, rating integer)
language sql stable security definer set search_path = ''
as $$
  select played_at, round(rating)::int from (
    select h.played_at, h.rating, h.match_id from public.rating_history h
    where h.user_id = p_user and h.discipline = p_discipline and (select auth.uid()) is not null
      and exists (select 1 from public.player_profiles pp where pp.id = p_user)
    order by h.played_at desc, h.match_id desc limit greatest(least(coalesce(p_limit, 30), 100), 1)
  ) t order by played_at, match_id;
$$;

revoke all on function public.rating_leaderboard(text, text, smallint, smallint, integer, integer) from public, anon;
revoke all on function public.player_rating_summary(uuid) from public, anon;
revoke all on function public.player_rated_matches(uuid, integer) from public, anon;
revoke all on function public.player_rating_history(uuid, text, integer) from public, anon;
grant execute on function public.rating_leaderboard(text, text, smallint, smallint, integer, integer) to authenticated;
grant execute on function public.player_rating_summary(uuid) to authenticated;
grant execute on function public.player_rated_matches(uuid, integer) to authenticated;
grant execute on function public.player_rating_history(uuid, text, integer) to authenticated;
