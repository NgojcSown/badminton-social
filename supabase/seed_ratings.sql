-- Ratings seed (ITA-34): a past "rating league" play session per city with confirmed singles + doubles results so both
-- leaderboards have >= 15 ranked players per discipline after `pnpm db:reset`. Runs last (after profile levels are final).
-- Outcomes are deterministic: the stronger skill_level usually wins, a hash decides the upsets.
do $$
declare
  prov text; sid uuid; court uuid; host uuid; pl uuid[]; m int; k int; t int; mid uuid; a uuid[]; b uuid[];
  a_wins boolean; three boolean; seq int := 0; strength double precision;
  lvl jsonb;
begin
  for prov in select unnest(array['01', '79']) loop
    select id into court from public.courts where status = 'published' and province_code = prov order by name limit 1;
    select array_agg(id order by id) into pl from public.profiles where province_code = prov and banned_at is null;
    m := cardinality(pl);
    continue when m < 16 or court is null;
    host := pl[1];
    sid := ('a7a70000-0000-4000-8000-0000000000' || (case prov when '01' then '01' else '02' end))::uuid;
    insert into public.play_sessions (id, host_id, court_id, title, starts_at, ends_at, max_slots, visibility, status)
    values (sid, host, court, case prov when '01' then 'Giải giao hữu Hà Nội (xếp hạng)' else 'Giải giao hữu Sài Gòn (xếp hạng)' end,
            now() - interval '40 days', now() - interval '40 days' + interval '3 hours', 40, 'public', 'open')
    on conflict do nothing;
    select jsonb_object_agg(id::text, skill_level) into lvl from public.profiles where id = any (pl);
    -- singles: i vs i+k, k = 1..3 -> every player is in 6 singles matches
    for k in 1..3 loop
      for t in 1..m loop
        seq := seq + 1;
        a := array[pl[t]]; b := array[pl[1 + (t - 1 + k) % m]];
        strength := coalesce((lvl ->> a[1]::text)::int, 3) - coalesce((lvl ->> b[1]::text)::int, 3);
        a_wins := strength + ((abs(hashtext(a[1]::text || b[1]::text || seq::text)) % 5) - 2) * 0.9 > 0;
        three := abs(hashtext(seq::text || 'g')) % 3 = 0;
        mid := ('a7a7a700-0000-4000-8000-' || lpad(to_hex(seq), 12, '0'))::uuid;
        insert into public.session_matches (id, session_id, recorded_by, status, confirmed_by, created_at, resolved_at)
        values (mid, sid, a[1], 'confirmed', b[1], now() - interval '39 days' + seq * interval '7 minutes', now() - interval '39 days' + seq * interval '7 minutes');
        insert into public.match_players (match_id, user_id, side) values (mid, a[1], 'a'), (mid, b[1], 'b');
        insert into public.match_games (match_id, game_no, score_a, score_b)
        select mid, g, sa, sb from (values
          (1, case when a_wins then 21 else 14 end, case when a_wins then 14 else 21 end),
          (2, case when three then (case when a_wins then 17 else 21 end) else (case when a_wins then 21 else 16 end) end,
              case when three then (case when a_wins then 21 else 17 end) else (case when a_wins then 16 else 21 end) end),
          (3, case when a_wins then 21 else 18 end, case when a_wins then 19 else 21 end)) x (g, sa, sb)
        where g <= case when three then 3 else 2 end;
      end loop;
    end loop;
    -- doubles: (i, i+1) vs (i+2, i+3) and (i, i+4) vs (i+1, i+5) -> every player is in >= 8 doubles matches
    for k in 1..2 loop
      for t in 1..m loop
        seq := seq + 1;
        if k = 1 then
          a := array[pl[t], pl[1 + t % m]]; b := array[pl[1 + (t + 1) % m], pl[1 + (t + 2) % m]];
        else
          a := array[pl[t], pl[1 + (t + 3) % m]]; b := array[pl[1 + t % m], pl[1 + (t + 4) % m]];
        end if;
        strength := (coalesce((lvl ->> a[1]::text)::int, 3) + coalesce((lvl ->> a[2]::text)::int, 3)) - (coalesce((lvl ->> b[1]::text)::int, 3) + coalesce((lvl ->> b[2]::text)::int, 3));
        a_wins := strength * 0.5 + ((abs(hashtext(a[1]::text || b[2]::text || seq::text)) % 5) - 2) * 0.9 > 0;
        three := abs(hashtext(seq::text || 'g')) % 3 = 0;
        mid := ('a7a7a700-0000-4000-8000-' || lpad(to_hex(seq), 12, '0'))::uuid;
        insert into public.session_matches (id, session_id, recorded_by, status, confirmed_by, created_at, resolved_at)
        values (mid, sid, a[1], 'confirmed', b[1], now() - interval '39 days' + seq * interval '7 minutes', now() - interval '39 days' + seq * interval '7 minutes');
        insert into public.match_players (match_id, user_id, side)
        values (mid, a[1], 'a'), (mid, a[2], 'a'), (mid, b[1], 'b'), (mid, b[2], 'b');
        insert into public.match_games (match_id, game_no, score_a, score_b)
        select mid, g, sa, sb from (values
          (1, case when a_wins then 21 else 15 end, case when a_wins then 15 else 21 end),
          (2, case when three then (case when a_wins then 18 else 21 end) else (case when a_wins then 21 else 12 end) end,
              case when three then (case when a_wins then 21 else 18 end) else (case when a_wins then 12 else 21 end) end),
          (3, case when a_wins then 21 else 17 end, case when a_wins then 19 else 21 end)) x (g, sa, sb)
        where g <= case when three then 3 else 2 end;
      end loop;
    end loop;
  end loop;
  perform public.recompute_ratings();
end $$;
