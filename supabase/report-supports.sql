-- CityEye: "Me too" — neighbors confirm they see the same problem
-- Already applied to the City Eye project (migration report_supports).
-- One support per browser (random code kept in localStorage); codes are never readable via the API.
alter table public.reports add column if not exists support_count integer not null default 0;

create table if not exists public.report_supports (
  report_id uuid not null references public.reports (id) on delete cascade,
  supporter text not null check (char_length(supporter) between 16 and 64),
  created_at timestamptz not null default now(),
  primary key (report_id, supporter)
);
alter table public.report_supports enable row level security;

drop policy if exists "Anyone can support a visible report" on public.report_supports;
create policy "Anyone can support a visible report"
  on public.report_supports for insert to anon, authenticated
  with check (exists (select 1 from public.reports r where r.id = report_id and r.hidden = false));

create or replace function public.bump_report_support_count()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.reports set support_count = support_count + 1 where id = new.report_id;
  return new;
end;
$$;
revoke all on function public.bump_report_support_count() from public, anon, authenticated;

drop trigger if exists report_supports_count on public.report_supports;
create trigger report_supports_count
  after insert on public.report_supports
  for each row execute function public.bump_report_support_count();

-- The report insert policy also requires support_count = 0 (see admin-moderation.sql for the full policy).
