-- Partner search seed (ITA-26): snapped home points + weekly availability for the test accounts and
-- the 30 seed players (5eed...01-30: odd = Hà Nội, even = TP.HCM), plus a few invites for player1.
-- Points are generated through the same 0.01 degree snapping the app uses.

insert into public.partner_locations (user_id, home_point)
select p.id,
  extensions.st_point(round((case when p.province_code = '01' then 105.80 else 106.70 end
                             + ((abs(hashtext(p.id::text)) % 1600) - 800) / 10000.0)::numeric, 2)::float8,
                      round((case when p.province_code = '01' then 21.03 else 10.78 end
                             + ((abs(hashtext(p.id::text || 'y')) % 1600) - 800) / 10000.0)::numeric, 2)::float8)::extensions.geography
from public.profiles p
where p.province_code is not null
on conflict (user_id) do nothing;

update public.profiles set play_style = (array['singles', 'doubles', 'mixed'])[1 + (right(id::text, 12)::int % 3)]
where id::text like '5eed0000-%' and play_style is null;

-- Everyone plays Tue/Thu evening or weekend morning, shifted a little by id so overlaps vary.
insert into public.availability_slots (user_id, weekday, start_time, end_time)
select p.id, d.weekday, d.s + make_interval(hours => (n % 3)::int), d.s + make_interval(hours => (n % 3)::int + 2)
from (select id, coalesce(nullif(regexp_replace(right(id::text, 12), '\D', '', 'g'), '')::bigint, 0) % 1000 as n
      from public.profiles where province_code is not null) p
cross join (values (2::smallint, time '18:00'), (4::smallint, time '18:00'), (6::smallint, time '07:00')) d (weekday, s)
where (p.n + d.weekday) % 3 <> 0
on conflict do nothing;

-- player1 (Hà Nội, 1111...) sent one invite and has one waiting.
insert into public.play_invites (sender_id, recipient_id, message, proposed_at)
values
  ('11111111-1111-4111-8111-111111111111', '5eed0000-0000-4000-8000-000000000003', 'Doubles on Saturday morning?', now() + interval '3 days'),
  ('5eed0000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111111', 'Up for a few games this week?', null)
on conflict do nothing;
