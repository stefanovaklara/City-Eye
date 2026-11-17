-- CityEye: optional user profiles
-- Already applied to the City Eye project (migration user_profiles).
-- Reporting without an account keeps working. Which account sent which report is private
-- (report_owners is readable only by its owner); a name appears on a report only when the
-- author turned on "Show my name on reports I send".
--
-- Supabase → Authentication → URL Configuration must allow the site's /auth/callback URL
-- (Site URL https://cityeye-mk.vercel.app, Redirect URLs https://cityeye-mk.vercel.app/** and
-- http://localhost:3000/**) so confirmation and password-reset links land on the site.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 2 and 40),
  show_name boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Users read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Users update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "Users create own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));

-- A profile row is created for every new account.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  wanted text := trim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
begin
  insert into public.profiles (id, display_name)
  values (new.id, case when char_length(wanted) between 2 and 40 then wanted end)
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table if not exists public.report_owners (
  report_id uuid primary key references public.reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists report_owners_user_id_idx on public.report_owners (user_id);
alter table public.report_owners enable row level security;
create policy "Users see their own reports" on public.report_owners for select to authenticated using (user_id = (select auth.uid()));

alter table public.reports add column if not exists reporter_name text;

-- Snapshot the author's public name (only if they opted in) and link the report to their account.
create or replace function public.set_report_reporter()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  new.reporter_name := (
    select p.display_name from public.profiles p
    where p.id = auth.uid() and p.show_name and p.display_name is not null
  );
  return new;
end;
$$;
revoke all on function public.set_report_reporter() from public, anon, authenticated;
create trigger reports_set_reporter before insert on public.reports for each row execute function public.set_report_reporter();

create or replace function public.link_report_owner()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null then
    insert into public.report_owners (report_id, user_id) values (new.id, auth.uid()) on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.link_report_owner() from public, anon, authenticated;
create trigger reports_link_owner after insert on public.reports for each row execute function public.link_report_owner();

-- Authors can still see their own reports if a moderator hides them.
drop policy if exists "Public can read visible reports" on public.reports;
create policy "Public can read visible reports"
  on public.reports for select to anon, authenticated
  using (
    hidden = false
    or public.is_admin()
    or exists (select 1 from public.report_owners o where o.report_id = id and o.user_id = (select auth.uid()))
  );
