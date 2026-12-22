# between — Deployment Guide

This guide takes a clean environment through deploying **between** to **Vercel** with **Neon PostgreSQL**, optional **Spotify** integration, and custom domain **`between.745482.xyz`**.

---

## 1. Prerequisites

- Node.js 20+ (developed with Node 24) and npm
- GitHub (or GitLab/Bitbucket) repository connected to Vercel
- A [Neon](https://neon.tech) account
- A [Vercel](https://vercel.com) account
- *(Optional)* A [Spotify Developer](https://developer.spotify.com/dashboard) app for listening presence
- DNS access for **`745482.xyz`**

---

## 2. Create & Migrate Neon PostgreSQL

1. In Neon, create a project (e.g. `between-production`) in a region close to your Vercel Functions region (e.g. `us-east-1` / `us-east-2`).
2. Copy the **pooled** PostgreSQL connection string from **Connection Details**:
   ```text
   postgresql://<USER>:<PASSWORD>@<EP-HOST>.aws.neon.tech/neondb?sslmode=require
   ```
3. Configure `.env` locally (copy from `.env.example`) and run migrations:
   ```bash
   npm install
   cp .env.example .env
   npm run db:migrate
   ```
   This applies:
   - `001_initial_schema.sql` — users, sessions, spaces, moments, Same Moment, memories, capsules, shared objects, default prompts
   - `002_spotify_connections.sql` — encrypted Spotify OAuth tokens + cached playback snapshot
   - `003_media_storage_and_account_cleanup.sql` — `media_files` private binary storage + nullable `spaces.created_by`

> Dev helper: `npm run db:reset` drops all 13 `between` tables so you can re-run `npm run db:migrate` cleanly. Never expose it in production UI.

---

## 3. Configure Environment Variables in Vercel

Import the repository at [vercel.com/new](https://vercel.com/new). Vercel automatically detects `vercel.json` (`framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`).

Under **Project Settings → Environment Variables**, add:

| Variable | Value | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Your Neon connection string (`postgresql://...sslmode=require`) | Required for live accounts, rooms, and media |
| `APP_URL` | `https://between.745482.xyz` | Canonical origin |
| `SPOTIFY_CLIENT_ID` | *(Optional)* Spotify app Client ID | Required only for Spotify integration |
| `SPOTIFY_CLIENT_SECRET` | *(Optional)* Spotify app Client Secret | Required only for Spotify integration |
| `SPOTIFY_REDIRECT_URI` | *(Optional)* `https://between.745482.xyz/api/spotify/callback` | Must match Spotify Dashboard exactly |
| `SPOTIFY_TOKEN_KEY` | *(Optional)* Random string | Encrypts stored Spotify tokens (AES-256-GCM) |

Do **not** prefix secrets with `VITE_`. Do **not** set `NODE_ENV=production` during install/build (Vercel sets production mode internally while keeping `devDependencies` installed for Vite/TypeScript).

---

## 4. Routing & Serverless Architecture

`vercel.json` defines:
1. `/api/(.*)` → `/api` (`api/index.ts`, which wraps the shared Web `Request`/`Response` handler in `server/api.ts`, with `bodyParser: false` so JSON and 2 MB base64 photo uploads pass through verbatim).
2. `/(.*)` → `/index.html` (SPA fallback for `/landing`, `/app`, `/app/demo`, `/join/:code`, `/login`, `/signup`).

Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` on `/api/*`) are configured in `vercel.json`.

---

## 5. Spotify Developer App Setup (Optional)

1. Open [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and create an app.
2. Under **Settings → Redirect URIs**, add and click **Save**:
   - Production: `https://between.745482.xyz/api/spotify/callback`
   - Local dev: `http://127.0.0.1:5173/api/spotify/callback` *(Spotify rejects `localhost` for new apps; browse locally at `http://127.0.0.1:5173` so cookies match.)*
3. Under **User Management**, add both your Spotify email and your partner's Spotify email while in Development Mode.
4. Copy **Client ID** and **Client Secret** into `.env` (local) and Vercel Environment Variables (production).

---

## 6. Connect Custom Domain (`between.745482.xyz`)

1. In Vercel → **Project Settings → Domains**, add `between.745482.xyz`.
2. In your DNS provider (e.g. Cloudflare), create the record Vercel shows — typically:

| Type | Name | Target / Value | Proxy (Cloudflare) |
| --- | --- | --- | --- |
| `CNAME` | `between` | `cname.vercel-dns.com` | DNS only while issuing TLS |

3. Confirm TLS is active in Vercel and verify:
   ```bash
   curl -s https://between.745482.xyz/api/health
   ```
   Expected:
   ```json
   { "ok": true, "databaseConfigured": true, "demoAvailable": true }
   ```

---

## 7. Smoke Test Checklist

1. Visit `/` and `/landing` directly.
2. Visit `/app/demo` and verify sample room, Same Moment reveal, and sample Spotify strip.
3. Sign up two real accounts, create a room, open `/join/<code>` with the second account, and verify both stay inside the room across logins.
4. Upload a photo in `/app/moments` and confirm it loads via `/api/media/<id>`.
5. Connect and unlink Spotify in `/app/settings`.
6. Test **Leave room** / **Delete room** / **Delete account**.

---

## 8. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `/api/health` returns HTML | Rewrite order broken | Ensure `/api/(.*) -> /api` appears before `/(.*) -> /index.html` in `vercel.json` |
| `503 DATABASE_UNCONFIGURED` | Missing `DATABASE_URL` | Add `DATABASE_URL` in Vercel Environment Variables and redeploy |
| Spotify `redirect_uri: Not matching configuration` | Exact URI mismatch or using `localhost` | Use `http://127.0.0.1:5173/api/spotify/callback` locally and `https://between.745482.xyz/api/spotify/callback` in production |
| `relation "users" does not exist` | Migrations not applied | Run `npm run db:migrate` against the production `DATABASE_URL` |
| DNS / `EAI_AGAIN` during `db:migrate` | Local DNS or wrong endpoint | Check the host in Neon Dashboard; switch DNS to `1.1.1.1` / `8.8.8.8` or test on a hotspot |

---

## 9. Updates & Rollback

- Push to `main`; Vercel rebuilds and deploys automatically.
- Add new SQL migrations sequentially under `db/migrations/` and run `npm run db:migrate`.
- Roll back anytime from **Vercel → Deployments → Instant Rollback**.
