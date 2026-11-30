-- ITA-397 (D1 of ITA-391): reports_set_target_user nulled target_user_id for 'conversation' and 'review'.
-- Derive the reported user for every allowed target type; an unknown type is rejected, never silently NULL.
create or replace function public.reports_set_target_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Trusted callers (seed, service role, no end-user JWT) keep what they pass.
  if (select auth.uid()) is null then return new; end if;
  new.target_user_id := case new.target_type
    when 'user' then new.target_id
    when 'post' then (select author_id from public.posts where id = new.target_id)
    when 'comment' then (select author_id from public.post_comments where id = new.target_id)
    when 'message' then (select sender_id from public.messages where id = new.target_id)
    when 'review' then (select user_id from public.court_reviews where id = new.target_id)
    when 'conversation' then (select case when c.user_a = (select auth.uid()) then c.user_b else c.user_a end
                                from public.conversations c where c.id = new.target_id)
    else null
  end;
  if new.target_type not in ('user', 'post', 'comment', 'message', 'review', 'conversation') then
    raise exception 'unsupported report target type' using errcode = '22023';
  end if;
  return new;
end;
$$;
