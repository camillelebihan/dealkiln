# Dealkiln — Boston edition

A shared startup database, deal-flow pipeline and ecosystem dashboard for a small investment team.
Data comes from the official Dealroom API, from CSV exports, and from the team's own edits.

Next.js 15 (App Router) · Supabase (Postgres, auth, row-level security) · deploys on Vercel.

## What it does

| | |
|---|---|
| **01 Companies** | Search, filter (sector, country, watchlist) and sort every profile. Add from Dealroom in one click or by hand. Each profile has team notes, an edit form and a Sync button for Dealroom-linked companies. |
| **02 Pipeline** | Kanban from Sourcing to Committee, Closed and Passed. Drag cards or use the arrows. Each deal stores the round, ask, pre-money (with implied dilution), owner, due date, next step, thesis and risks. |
| **03 Dashboard** | Funding by sector and city, companies by country, founding cohorts and the pipeline funnel, for all companies or the watchlist. |
| **04 Import** | Search Dealroom for one company, pull a list with Dealroom's filter syntax (up to 500 at a time), or upload a CSV. Columns are matched automatically and you can change the matching. Re-imports update existing companies without touching notes, tags or the watchlist. |

Only emails listed in `team_members` can see or change anything. Row-level security enforces this in the database, not only in the app.

## Sign-in (currently off)

Sign-in is off for now: anyone who opens the site goes straight in, and notes and deals are recorded under `OPEN_MODE_EMAIL`.
To require sign-in again:
1. Run `supabase/migrations/disable_open_mode.sql` in the Supabase SQL editor.
2. Set `REQUIRE_SIGN_IN=true` in Vercel and redeploy.
3. In Supabase → Authentication → URL Configuration, set the Site URL to the live address and add `<site>/auth/callback` as a redirect URL.

## Setup (about 10 minutes)

1. **Supabase**: create a project, open the SQL editor, run `supabase/schema.sql`, then `supabase/migrations/boston.sql` (and `enable_open_mode.sql` if you want no sign-in), then add your team:
   ```sql
   insert into public.team_members (email, role) values ('you@example.com', 'admin');
   ```
   In Authentication → URL Configuration, set the Site URL to your Vercel domain and add `http://localhost:3000/auth/callback` and `https://YOUR-DOMAIN/auth/callback` as redirect URLs.
2. **Dealroom**: create an API key in your Dealroom dashboard. Your Dealroom plan must include API access, and every call uses credits.
3. **Environment**: copy `.env.example` to `.env.local` and fill it in. `DEALROOM_API_TOKEN` is only ever read on the server.
4. **Run**:
   ```bash
   npm install
   npm run dev
   ```
5. **Deploy**: push to GitHub, import the repo in Vercel, and add the same environment variables there.

## Dealroom notes

- The client lives in `lib/dealroom.ts` and calls `GET /data/search`, `GET /data/companies/{uuid}` and `GET /data/companies` with Bearer auth. Set `DEALROOM_API_VERSION` to pin an API version.
- Field mapping (`mapCompany`): `uuid`, `name`, `tagline`, `locations[role=hq]`, `taxonomy[].name` → sectors, `funding.total`, `valuation.value`, `employees_count`, `links.website`, `image`. If your account returns a field under a different name, adjust it there.
- Error messages for 401, 402 (out of credits), 403, 404 and 429 are shown in the UI.
- Use the data within your Dealroom licence terms, which includes not sharing it outside your team.

## CSV notes

Recognised headers include Dealroom export names such as `Name`, `HQ city`, `HQ country`, `Industries`, `Total funding (USD M)`, `Launch date` and `Employees`, plus common CRM variants. Columns ending in `(USD M)` are read as millions. Employee ranges like `11-50` keep the lower bound.

## Structure

```
app/                 routes: companies, pipeline, dashboard, import, login
app/actions.ts       every server action (writes, Dealroom calls, imports)
components/          client pieces: menu, pipeline board, importers
lib/dealroom.ts      Dealroom API client (server-only)
lib/companies.ts     de-duplicating save for imports and syncs
supabase/schema.sql  tables, triggers and RLS
```
