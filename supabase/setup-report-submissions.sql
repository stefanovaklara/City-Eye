-- CityEye: enable "Report a problem" (with optional photos)
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- What it does:
--   1. Adds an optional image_url column to public.reports
--   2. Makes new reports start as "open"
--   3. Lets visitors (anon) create reports, with the same limits the form enforces
--   4. Creates a public "report-photos" storage bucket (JPG/PNG/WebP, max 5 MB)
--      and lets visitors upload into it
--
-- Assumes public.reports already has: id (default value), title, description,
-- category, location, status, created_at (default now()).

-- 1. Photo column -----------------------------------------------------------
alter table public.reports
  add column if not exists image_url text;

-- 2. New reports start as open ---------------------------------------------
alter table public.reports
  alter column status set default 'open';

-- 3. Allow anonymous submissions -------------------------------------------
-- These policies only take effect when Row Level Security is enabled on the
-- table (Supabase enables it by default). Reading reports keeps working with
-- whatever SELECT policy you already have.
drop policy if exists "Anyone can submit a report" on public.reports;
create policy "Anyone can submit a report"
  on public.reports
  for insert
  to anon, authenticated
  with check (
    status = 'open'
    and char_length(title) between 5 and 120
    and char_length(location) between 3 and 160
    and char_length(description) between 20 and 2000
    and category in (
      'Roads & sidewalks',
      'Street lighting',
      'Waste & recycling',
      'Parks & green spaces',
      'Water & drainage',
      'Other'
    )
    and (image_url is null or image_url like '%/storage/v1/object/public/report-photos/%')
  );

-- 4. Photo storage ----------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-photos', 'report-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can upload report photos" on storage.objects;
create policy "Anyone can upload report photos"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'report-photos');

-- Public buckets serve files without a SELECT policy, so nothing else is needed
-- for photos to show on report pages.
