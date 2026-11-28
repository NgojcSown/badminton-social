-- ITA-67 (R1 R-1): chat (20261128001100) rebuilt reports_target_type_check without 'review',
-- so every court-review report was rejected. Re-add 'review' while keeping chat's 'conversation'.
alter table public.reports drop constraint reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check
  check (target_type in ('user', 'post', 'comment', 'message', 'review', 'conversation'));
