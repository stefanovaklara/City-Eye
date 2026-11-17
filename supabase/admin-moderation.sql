-- CityEye: admin panel and moderation
-- Already applied to the City Eye project (migrations admin_moderation and
-- admin_check_security_invoker). For a new project, run once in Supabase → SQL Editor
-- after setup-report-submissions.sql.
--
-- Add an admin: create the user in Supabase → Authentication → Users → Add user
-- (email + password, "Auto Confirm User"), then:
--   insert into public.admins (email) values ('someone@example.com');

create table if not exists public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

-- A signed-in user may read only their own admin row.
drop policy if exists "Users can see their own admin row" on public.admins;
create policy "Users can see their own admin row"
  on public.admins for select to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create or replace function public.is_admin()
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.reports add column if not exists hidden boolean not null default false;
alter table public.reports add column if not exists status_changed_at timestamptz;

drop policy if exists "Allow public read access to reports" on public.reports;
drop policy if exists "Public can read visible reports" on public.reports;
create policy "Public can read visible reports"
  on public.reports for select to anon, authenticated
  using (hidden = false or public.is_admin());

drop policy if exists "Admins can update reports" on public.reports;
create policy "Admins can update reports"
  on public.reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete reports" on public.reports;
create policy "Admins can delete reports"
  on public.reports for delete to authenticated
  using (public.is_admin());

drop policy if exists "Anyone can submit a report" on public.reports;
create policy "Anyone can submit a report"
  on public.reports for insert to anon, authenticated
  with check (
    status = 'open'
    and hidden = false
    and status_changed_at is null
    and char_length(title) between 5 and 120
    and char_length(location) between 3 and 160
    and char_length(description) between 20 and 2000
    and category in ('Roads & sidewalks', 'Street lighting', 'Waste & recycling', 'Parks & green spaces', 'Water & drainage', 'Other')
    and (image_url is null or image_url like '%/storage/v1/object/public/report-photos/%')
  );
