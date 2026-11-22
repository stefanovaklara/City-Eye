-- CityEye: follow reports, conversations and neighborhoods, and get in-app notifications.
-- Already applied to the City Eye project (migration follows_notifications).
-- People follow what they report, comment on or start automatically; they can also follow
-- by hand and unfollow at any time. Notifications are written only by database triggers and
-- each person can read, mark as read or delete only their own.

create table if not exists public.follows (
  user_id uuid not null references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('report', 'discussion', 'area')),
  target_id text not null check (char_length(target_id) between 2 and 64),
  created_at timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);
create index if not exists follows_target_idx on public.follows (target_type, target_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('status', 'comment', 'official', 'discussion', 'reply')),
  report_id uuid references public.reports (id) on delete cascade,
  discussion_id uuid references public.discussions (id) on delete cascade,
  area text,
  title text,
  status text,
  actor_name text,
  excerpt text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (user_id) where read_at is null;
create index if not exists notifications_report_idx on public.notifications (report_id);
create index if not exists notifications_discussion_idx on public.notifications (discussion_id);

alter table public.follows enable row level security;
alter table public.notifications enable row level security;

create policy "Users see own follows" on public.follows for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users follow" on public.follows for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Users unfollow" on public.follows for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Users see own notifications" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users mark own notifications" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users clear own notifications" on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

-- Only read_at may change from the app.
revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Automatic follows -------------------------------------------------------------

create or replace function public.follow_own_report()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.follows (user_id, target_type, target_id)
    values (new.user_id, 'report', new.report_id::text)
    on conflict do nothing;
  return null;
end;
$$;
revoke all on function public.follow_own_report() from public, anon, authenticated;
create trigger report_owners_follow after insert on public.report_owners
  for each row execute function public.follow_own_report();

-- Notifications -----------------------------------------------------------------

create or replace function public.notify_report_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status is distinct from old.status and not new.hidden then
    insert into public.notifications (user_id, kind, report_id, title, status)
      select f.user_id, 'status', new.id, new.title, new.status
      from public.follows f
      where f.target_type = 'report' and f.target_id = new.id::text
        and f.user_id is distinct from auth.uid();
  end if;
  return null;
end;
$$;
revoke all on function public.notify_report_status() from public, anon, authenticated;
create trigger reports_notify_status after update of status on public.reports
  for each row execute function public.notify_report_status();

create or replace function public.notify_report_comment()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  report_title text;
begin
  select r.title into report_title from public.reports r where r.id = new.report_id;
  insert into public.notifications (user_id, kind, report_id, title, actor_name, excerpt)
    select f.user_id, case when new.is_official then 'official' else 'comment' end,
           new.report_id, report_title, new.author_name, left(new.body, 140)
    from public.follows f
    where f.target_type = 'report' and f.target_id = new.report_id::text
      and f.user_id is distinct from new.user_id;
  if new.user_id is not null then
    insert into public.follows (user_id, target_type, target_id)
      values (new.user_id, 'report', new.report_id::text) on conflict do nothing;
  end if;
  return null;
end;
$$;
revoke all on function public.notify_report_comment() from public, anon, authenticated;
create trigger report_comments_notify after insert on public.report_comments
  for each row execute function public.notify_report_comment();

create or replace function public.notify_new_discussion()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.notifications (user_id, kind, discussion_id, area, title, actor_name, excerpt)
    select f.user_id, 'discussion', new.id, new.area, new.title, new.author_name, left(new.body, 140)
    from public.follows f
    where f.target_type = 'area' and f.target_id = new.area
      and f.user_id is distinct from new.user_id;
  if new.user_id is not null then
    insert into public.follows (user_id, target_type, target_id)
      values (new.user_id, 'discussion', new.id::text) on conflict do nothing;
  end if;
  return null;
end;
$$;
revoke all on function public.notify_new_discussion() from public, anon, authenticated;
create trigger discussions_notify after insert on public.discussions
  for each row execute function public.notify_new_discussion();

create or replace function public.notify_discussion_reply()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  parent record;
begin
  select d.title, d.area into parent from public.discussions d where d.id = new.discussion_id;
  insert into public.notifications (user_id, kind, discussion_id, area, title, actor_name, excerpt)
    select f.user_id, 'reply', new.discussion_id, parent.area, parent.title, new.author_name, left(new.body, 140)
    from public.follows f
    where f.target_type = 'discussion' and f.target_id = new.discussion_id::text
      and f.user_id is distinct from new.user_id;
  if new.user_id is not null then
    insert into public.follows (user_id, target_type, target_id)
      values (new.user_id, 'discussion', new.discussion_id::text) on conflict do nothing;
  end if;
  return null;
end;
$$;
revoke all on function public.notify_discussion_reply() from public, anon, authenticated;
create trigger discussion_replies_notify after insert on public.discussion_replies
  for each row execute function public.notify_discussion_reply();

-- Keep each inbox small: notifications older than 90 days are removed when new ones arrive.
create or replace function public.trim_notifications()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.notifications where user_id = new.user_id and created_at < now() - interval '90 days';
  return null;
end;
$$;
revoke all on function public.trim_notifications() from public, anon, authenticated;
create trigger notifications_trim after insert on public.notifications
  for each row execute function public.trim_notifications();
