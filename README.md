# FitTrack

A single-user health tracker: daily routine, food log, weight trend, analytics and weekly reports.
Next.js 15, TypeScript, Tailwind v4, Drizzle, Postgres (Neon), Vercel Blob. No AI calls and no login.

## Local setup

Needs Node 22+ and any Postgres (a Neon database or a local one).

```bash
npm install
cp .env.example .env.local     # set DATABASE_URL
npm run db:push                # create the tables (drizzle-kit push)
npm run db:seed                # default routine and supplement library
npm run dev                    # http://localhost:3000
```

- Without `BLOB_READ_WRITE_TOKEN`, local photos are stored inline in the database. On Vercel the token is required.
- The seed sets the plan start date to today. To choose another: `SEED_START_DATE=2026-12-01 npm run db:seed`. You can also change it in Settings.

## Deploy to Vercel

1. Push this folder to a Git repository and import it at vercel.com/new (or run `npx vercel`).
2. In the project, open **Storage** and add **Neon** (free tier) from the Marketplace. It sets `DATABASE_URL`.
3. In **Storage**, create a **Blob** store with **public** access. It sets `BLOB_READ_WRITE_TOKEN`.
4. There is no login. Anyone with the URL can read and edit your data, so keep the URL private or add Vercel Deployment Protection.
5. Create and seed the production database once, from your machine:
   ```bash
   npx vercel link
   npx vercel env pull .env.local
   npm run db:push
   npm run db:seed
   ```
   Check that `DATABASE_URL` actually arrived in `.env.local`. Variables marked sensitive are not pulled; copy the pooled connection string from the Neon console instead.
6. Deploy (or redeploy). On your phone, open the site and use **Add to Home Screen**.

Schema changes later: edit `src/db/schema.ts`, then `npm run db:push`. SQL migrations are in `drizzle/`
(`npm run db:generate`, `npm run db:migrate`); use either push or migrate on a given database, not both.

## Scripts

`npm test` (day boundary, caffeine, weekly score, moving average) · `npm run typecheck` · `npm run build` · `npm run icons`

## How things are counted

| Rule | Definition |
| --- | --- |
| Plan day | Starts at 10:00 AM IST (changeable). A 2 AM tick belongs to the previous day. |
| Sleep | Logged against the night it started. |
| Routine % | Ticked required items plus custom items. Optional items are ignored. |
| Streak | Consecutive days at 80% or more. An unfinished today doesn't break it. |
| Water | Quick-adds plus ticked water items (the amount is read from the label, e.g. "500 ml water"). |
| Caffeine | From ticked supplements with a caffeine value. Tea and coffee are not tracked. The 9 PM rule uses the time you tapped. |
| Score | Routine 30, calories within ±10% 20, protein at target 20, workouts 15, sleep consistency 15. A ≥85, B ≥70, C ≥55. |
| Sleep consistency | Full marks at ±30 min bedtime deviation, none at ±120 min. Needs 3 nights. |
| Goal date | Linear trend over the last 28 days; needs 14 days of data. |
| Editing the routine | Removed items stay in past days' numbers. |

Reports are created when you next open the app after a week ends, and are stored. After back-filling old days, use **Recalculate** on the Reports page.

## Offline and privacy

Ticks made offline are queued on the device and sync when you reconnect (other writes need a connection).
Blob photo URLs are public but unguessable: anyone you give a URL to can view that photo.
The JSON export holds all data; import replaces everything. Exports don't include photo files stored in Blob, only their URLs,
and imports are limited to 4 MB.

## Health note

This is a log, not medical advice. The seeded Black Spider 25 is sold as containing **ephedra** with a high dose of caffeine.
Talk to a doctor before taking it, especially before exercise. You can remove it in Settings → Routine editor.
