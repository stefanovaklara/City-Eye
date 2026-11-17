-- CityEye: map positions for reports
-- Already applied to the City Eye project (migration report_coordinates).
-- Coordinates come from the phone's GPS ("Use my location") or from looking up the typed address.
alter table public.reports add column if not exists latitude double precision;
alter table public.reports add column if not exists longitude double precision;

alter table public.reports drop constraint if exists reports_latitude_range;
alter table public.reports add constraint reports_latitude_range check (latitude is null or latitude between -90 and 90);
alter table public.reports drop constraint if exists reports_longitude_range;
alter table public.reports add constraint reports_longitude_range check (longitude is null or longitude between -180 and 180);
alter table public.reports drop constraint if exists reports_coordinates_together;
alter table public.reports add constraint reports_coordinates_together check ((latitude is null) = (longitude is null));
