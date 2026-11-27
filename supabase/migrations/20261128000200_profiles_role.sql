-- App role used for authorization (admin tools arrive in later milestones).
-- Not in the authenticated UPDATE column grant, so users cannot promote themselves.
alter table public.profiles
  add column role text not null default 'user' check (role in ('user', 'admin'));
