# CityEye

**See something? Say something.** CityEye is a civic reporting web app: neighbors report everyday city problems such as potholes, broken streetlights, and overflowing bins, and follow them until they're fixed. It starts with North Macedonia and is built to work in any city.

**Live:** [cityeye-mk.vercel.app](https://cityeye-mk.vercel.app) · Macedonian and English

![CityEye home page](docs/screenshots/home.png)

## Why

Small problems stay unfixed because reporting them is a hassle and nobody can see what's already been reported. CityEye makes a report take about a minute, puts every report on a public map, and shows its status as the city works on it. That way the same pothole isn't reported fifty times, and neighbors can see things get fixed.

## Features

**Reporting**
- Interactive map of North Macedonia's municipalities: pick your city, pick the problem, and the form opens pre-filled
- Report form with optional photo (resized in the browser), GPS location, address lookup that says whether the report will land on the map, and a "someone already reported this nearby" hint
- Works without an account; optional profiles keep your reports in one place
- Basic bot protection (honeypot, minimum fill time, rate limits)

**Following up**
- Reports list with search (Cyrillic and Latin city names), category and status filters, shareable URLs
- Full-screen map of every report, colored by status, with city shortcuts and "my location"
- Report pages with status progress, "Me too", comments, official updates and share buttons
- Follow reports, conversations and neighborhoods, with an in-app notification inbox

**Community and city**
- Neighborhood pages for Skopje's municipalities and other cities, with discussions
- Admin panel for status changes, official updates and moderation (flagging hides a post after 3 flags)
- Statistics page with live charts and an open-data CSV export

**Quality**
- Bilingual MK/EN throughout, picked from the browser and switchable
- Installable PWA with offline pages and automatic updates
- WCAG AA contrast, screen-reader labels and keyboard support; Lighthouse accessibility 100
- Row Level Security on every table, security headers, sitemap and robots

<table>
  <tr>
    <td><img src="docs/screenshots/home-pick-problem.png" alt="Picking a problem after choosing a city on the map" /></td>
    <td><img src="docs/screenshots/reports.png" alt="Reports list with filters" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/report-detail.png" alt="A report with status progress and Me too" /></td>
    <td><img src="docs/screenshots/neighborhoods.png" alt="Neighborhoods page with map and search" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/stats.png" alt="Statistics with weekly chart" /></td>
    <td>
      <img src="docs/screenshots/mobile-home.png" alt="Home on a phone" width="32%" />
      <img src="docs/screenshots/mobile-report.png" alt="Report form on a phone" width="32%" />
      <img src="docs/screenshots/mobile-reports.png" alt="Reports on a phone" width="32%" />
    </td>
  </tr>
</table>

## Tech stack

- **Next.js 16** (App Router, Server Components, Server Actions) and **React 19**
- **Tailwind CSS 4** plus CSS modules
- **Supabase**: Postgres with Row Level Security, Auth, Storage, database triggers for notifications
- **Leaflet** with OpenStreetMap tiles, Nominatim for addresses
- **Vercel** for hosting, preview deployments and a daily cron

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables (`.env.local`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase anon (public) key |
| `NEXT_PUBLIC_SITE_URL` | in production | Public URL, used for share previews, sitemap and sign-up emails |
| `NEXT_PUBLIC_CONTACT_EMAIL` | optional | Contact address shown on the Privacy page |
| `CRON_SECRET` | on Vercel | Protects the daily `/api/keepalive` cron |

Without the Supabase variables the build still succeeds and pages show a friendly "not available" state.

### Database

The SQL lives in [`supabase/`](supabase). For a new Supabase project, run the files once in the SQL Editor in this order:

1. `setup-report-submissions.sql`
2. `admin-moderation.sql`
3. `report-coordinates.sql`
4. `report-supports.sql`
5. `user-profiles.sql`
6. `community.sql`
7. `follows-notifications.sql`

To make someone an admin, add their email to `public.admins` (see the comment at the top of `admin-moderation.sql`).

## Project structure

```
app/            routes (home, reports, report, map, neighborhoods, stats, admin, profile…)
app/components/ shared UI: header/footer, Macedonia map, report map, PWA helpers
lib/            data queries, dictionaries (MK/EN), geo helpers, Supabase clients
supabase/       SQL for tables, RLS policies and triggers
public/         icons, manifest, service worker
```

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the Open Database License (ODbL)
- North Macedonia municipality boundaries from [klupp/opendata](https://github.com/klupp/opendata) (OpenStreetMap-derived)
- Address search by [Nominatim](https://nominatim.org/)

## License

No open-source license has been chosen yet, so all rights are reserved. Please get in touch before reusing the code.
