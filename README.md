# CityEye

CityEye is a civic reporting web app: neighbors report everyday city problems — potholes, broken streetlights, overflowing bins — and follow them until they're fixed. It starts with Macedonian cities and is built to work anywhere.

## Features

- **Landing page** with live numbers from Supabase (open / in progress / resolved), latest reports, categories with counts, impact numbers, FAQ and city shortcuts
- **Reports** (`/reports`): search (city names match in Cyrillic and Latin), category and status filters, sorting and "show more"; filters are kept in the URL so a view can be shared (`/reports?q=Skopje&status=open`)
- **Report details** (`/reports/[id]`): status progress, location with "open in map", date, optional photo, share buttons (Viber, WhatsApp, Facebook, X, email, native share), copy-link, related reports, per-report page title and share preview
- **Statistics** (`/stats`): reports shared, resolved share, this month, cities; weekly activity, status, categories and most active cities, each with hover details and a table view
- **My reports** (`/my-reports`): reports sent from this browser are remembered locally, so people can follow their status without an account
- **Report a problem** (`/report`): title, category, location, description and an optional photo (resized in the browser before upload). Works without JavaScript, has basic bot protection (honeypot + minimum fill time) and keeps what the person typed if something fails
- **Macedonian / English**: picked from the browser language, switchable from the header, remembered in a cookie
- **About** page, branded 404 and error pages, favicon, app icons, web manifest and Open Graph image

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables (`.env.local`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Your Supabase anon (public) key |
| `NEXT_PUBLIC_SITE_URL` | recommended in production | Public URL of the site, e.g. `https://cityeye.mk`. Used for absolute links in share previews |

On **Vercel** the same variables are set under Project → Settings → Environment Variables (already done for the `city-eye` project). Without them the build still succeeds, and pages show a "not available" message instead of data.

### Supabase setup

Already applied to the City Eye project (migration `report_submissions_and_photos`). For a new project, run
[`supabase/setup-report-submissions.sql`](supabase/setup-report-submissions.sql) once in **Supabase → SQL Editor**. It:

1. adds an optional `image_url` column to `public.reports`
2. makes new reports start as `open`
3. adds a policy that lets visitors insert reports within the same limits as the form
4. creates a public `report-photos` storage bucket (JPG/PNG/WebP, max 5 MB) and lets visitors upload to it

Until it's run, the form shows a friendly "submissions aren't enabled yet" message. If only the photo part is missing, reports are still saved without the photo.

> Free Supabase projects are paused after a period of inactivity. If the site suddenly shows "Reports aren't available right now", open the Supabase dashboard and restore the project.

## Project structure

```
app/
  page.tsx                 Landing page
  reports/                 Reports list, filters and report details
  report/                  "Report a problem" form and its server action
  about/                   About page
  stats/                   Statistics page
  my-reports/              Reports saved in this browser
  components/              Shared header, footer and language switcher
  actions/locale.ts        Saves the chosen language
lib/
  supabase.ts              Supabase client
  reports.ts               Report types, categories, statuses, date helpers
  report-queries.ts        Shared, per-request cached report query
  stats.ts                 Statistics and city detection (Cyrillic/Latin)
  my-reports.ts            "My reports" storage in the browser
  dictionaries.ts          Macedonian and English text
  i18n.ts                  Detects the visitor's language
supabase/
  setup-report-submissions.sql
```

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run start` — run the production build
- `npm run lint` — ESLint
