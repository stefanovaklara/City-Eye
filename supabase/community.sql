-- CityEye: community — comments on reports, official updates, neighborhood discussions.
-- Already applied to the City Eye project (migration community).
-- Reading is public. Posting needs an account. Names appear only when the author turned on
-- "Show my name" in their profile; otherwise posts are shown as "Neighbor".
-- Admin posts are marked official automatically. Three flags from different people hide a post
-- until a moderator looks at it. Each account can post at most 3 times a minute.

create table if not exists public.report_comments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  author_name text,
  body text not null check (char_length(trim(body)) between 2 and 1000),
  is_official boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists report_comments_report_idx on public.report_comments (report_id, created_at);
create index if not exists report_comments_user_idx on public.report_comments (user_id);

create table if not exists public.discussions (
  id uuid primary key default gen_random_uuid(),
  area text not null check (area ~ '^[a-z0-9-]{2,40}$'),
  kind text not null default 'discussion' check (kind in ('discussion', 'idea', 'question', 'alert')),
  title text not null check (char_length(trim(title)) between 5 and 120),
  body text not null check (char_length(trim(body)) between 10 and 4000),
  user_id uuid references auth.users (id) on delete set null,
  author_name text,
  is_official boolean not null default false,
  hidden boolean not null default false,
  reply_count integer not null default 0,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists discussions_area_idx on public.discussions (area, last_activity_at desc);
create index if not exists discussions_activity_idx on public.discussions (last_activity_at desc);
create index if not exists discussions_user_idx on public.discussions (user_id);

create table if not exists public.discussion_replies (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid not null references public.discussions (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  author_name text,
  body text not null check (char_length(trim(body)) between 2 and 2000),
  is_official boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists discussion_replies_discussion_idx on public.discussion_replies (discussion_id, created_at);
create index if not exists discussion_replies_user_idx on public.discussion_replies (user_id);

create table if not exists public.content_flags (
  target_type text not null check (target_type in ('comment', 'discussion', 'reply')),
  target_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (target_type, target_id, user_id)
);
create index if not exists content_flags_user_idx on public.content_flags (user_id);

-- Fill in author fields on the server, so nobody can post as someone else or as "official".
create or replace function public.community_guard()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  recent integer;
begin
  if uid is null then
    raise exception 'sign_in_required';
  end if;
  select
    (select count(*) from public.report_comments where user_id = uid and created_at > now() - interval '1 minute')
  + (select count(*) from public.discussions where user_id = uid and created_at > now() - interval '1 minute')
  + (select count(*) from public.discussion_replies where user_id = uid and created_at > now() - interval '1 minute')
  into recent;
  if recent >= 3 then
    raise exception 'rate_limited';
  end if;
  new.user_id := uid;
  new.author_name := (
    select p.display_name from public.profiles p
    where p.id = uid and p.show_name and p.display_name is not null
  );
  new.is_official := public.is_admin();
  new.hidden := false;
  new.created_at := now();
  if tg_table_name = 'discussions' then
    new.reply_count := 0;
    new.last_activity_at := now();
  end if;
  return new;
end;
$$;
revoke all on function public.community_guard() from public, anon, authenticated;

create trigger report_comments_guard before insert on public.report_comments for each row execute function public.community_guard();
create trigger discussions_guard before insert on public.discussions for each row execute function public.community_guard();
create trigger discussion_replies_guard before insert on public.discussion_replies for each row execute function public.community_guard();

create or replace function public.bump_discussion_activity()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.discussions
      set reply_count = reply_count + 1, last_activity_at = now()
      where id = new.discussion_id;
  elsif tg_op = 'DELETE' then
    update public.discussions
      set reply_count = greatest(reply_count - 1, 0)
      where id = old.discussion_id;
  end if;
  return null;
end;
$$;
revoke all on function public.bump_discussion_activity() from public, anon, authenticated;
create trigger discussion_replies_activity after insert or delete on public.discussion_replies
  for each row execute function public.bump_discussion_activity();

-- Three flags from different accounts hide the post until a moderator reviews it.
create or replace function public.apply_content_flag()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  total integer;
begin
  select count(*) into total from public.content_flags
    where target_type = new.target_type and target_id = new.target_id;
  if total >= 3 then
    if new.target_type = 'comment' then
      update public.report_comments set hidden = true where id = new.target_id and not is_official;
    elsif new.target_type = 'discussion' then
      update public.discussions set hidden = true where id = new.target_id and not is_official;
    else
      update public.discussion_replies set hidden = true where id = new.target_id and not is_official;
    end if;
  end if;
  return null;
end;
$$;
revoke all on function public.apply_content_flag() from public, anon, authenticated;
create trigger content_flags_apply after insert on public.content_flags
  for each row execute function public.apply_content_flag();

alter table public.report_comments enable row level security;
alter table public.discussions enable row level security;
alter table public.discussion_replies enable row level security;
alter table public.content_flags enable row level security;

create policy "Read visible comments" on public.report_comments for select to anon, authenticated
  using (hidden = false or user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Members comment" on public.report_comments for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Admins moderate comments" on public.report_comments for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Delete own or moderate comments" on public.report_comments for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Read visible discussions" on public.discussions for select to anon, authenticated
  using (hidden = false or user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Members start discussions" on public.discussions for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Admins moderate discussions" on public.discussions for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Delete own or moderate discussions" on public.discussions for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Read visible replies" on public.discussion_replies for select to anon, authenticated
  using (hidden = false or user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Members reply" on public.discussion_replies for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Admins moderate replies" on public.discussion_replies for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Delete own or moderate replies" on public.discussion_replies for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Members flag posts" on public.content_flags for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Admins see flags" on public.content_flags for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
