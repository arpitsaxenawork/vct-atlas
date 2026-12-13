# VCT Atlas — Production Deployment Checklist (Supabase + Vercel)

## 1. Provision Supabase Database
1. Create a new Supabase project.
2. Open the **SQL Editor** in Supabase and run the entire contents of `supabase/schema.sql`.
   - This creates all normalized tables (`territories`, `sub_regions`, `tournaments`, `tournament_links`, `teams`, `players`, `tournament_teams`, `matches`, `match_map_stats`, `sync_logs`) and pre-seeds the 5 Territories and 19 Sub-Regions.

## 2. Configure Local Environment
```bash
cp .env.example .env.local
```
Fill in `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL` — Project URL from Supabase Settings → API
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — `anon` public key
- `SUPABASE_SERVICE_ROLE_KEY` — `service_role` secret key (server-only)
- `PANDASCORE_API_KEY` — PandaScore Valorant API token
- `VLR_API_BASE_URL` — VLR API endpoint (e.g., `https://vlrggapi.vercel.app`)
- `CRON_SECRET` — Strong random string (used by Vercel Cron & `/admin/sync`)

## 3. Bootstrap Seed Data & Verify Health
```bash
npm run db:bootstrap
```
Start the app locally (`npm run dev`) and verify the health endpoint:
- Open `http://localhost:3000/api/health`
- Confirm `supabase: "connected"` and all required `env` flags are `true`.

## 4. Trigger Initial Full Sync
1. Open `http://localhost:3000/admin/sync`
2. Enter your `CRON_SECRET` to unlock the panel.
3. Click **Trigger Full Sync** and verify new rows appear in **Recent Sync Logs**.

## 5. Deploy to Vercel
1. Push the repository to GitHub.
2. Import the repository in **Vercel**.
3. Add all environment variables from `.env.local` in **Vercel → Project Settings → Environment Variables**.
4. Deploy. Vercel automatically registers the cron jobs in `vercel.json`:
   - `/api/sync?mode=live` every 5 minutes (`*/5 * * * *`)
   - `/api/sync?mode=full` every 6 hours (`0 */6 * * *`)
