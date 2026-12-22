# between — Deployment Guide

This guide deploys **between** to **Vercel** (primary, recommended) or **Netlify** (legacy config kept in `netlify.toml`), backed by **Neon PostgreSQL** and custom domain **`between.745482.xyz`**.

## Quick Vercel Deployment

1. Push your latest `main` branch to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import the `between` repository.
3. Vercel detects `vercel.json` automatically:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **API Route:** `/api/(.*)` routes to `api/index.ts` (wraps the shared Web `Request`/`Response` handler in `netlify/functions/api.ts`).
   - **SPA Fallback:** All other routes rewrite to `/index.html`.
4. Add **Environment Variables** in **Project Settings → Environment Variables** (for Production):
   - `DATABASE_URL` — your Neon pooled connection string (`postgresql://...?sslmode=require`)
   - `APP_URL` — `https://between.745482.xyz`
   - `SPOTIFY_CLIENT_ID` — *(optional)* from Spotify Developer Dashboard
   - `SPOTIFY_CLIENT_SECRET` — *(optional)* from Spotify Developer Dashboard
   - `SPOTIFY_REDIRECT_URI` — *(optional)* `https://between.745482.xyz/api/spotify/callback`
   - `SPOTIFY_TOKEN_KEY` — *(optional)* random secret for encrypting Spotify tokens at rest
   - Do **not** set `VITE_` prefixes on any secret. Do **not** manually set `NODE_ENV=production` in build env if installing devDependencies is skipped; Vercel handles Vite production mode automatically.
5. Click **Deploy**, then smoke-test `https://<your-vercel-url>/api/health` → expect `{"ok":true,"databaseConfigured":true,"demoAvailable":true}`.
6. Add **`between.745482.xyz`** in **Project Settings → Domains** and create the DNS record Vercel displays (typically `CNAME between -> cname.vercel-dns.com`, DNS only while TLS verifies).
7. In **Spotify Developer Dashboard → Settings → Redirect URIs**, add `https://between.745482.xyz/api/spotify/callback` and save.

---

> **Legacy Netlify notes:** Existing `netlify.toml` instructions remain below for reference.

This guide takes a clean environment through deploying BETWEEN to **Netlify** with **Neon PostgreSQL** and connecting the custom domain **`between.745482.xyz`**.

> **Status note:** Repository configuration (`netlify.toml`, `db/migrations/001_initial_schema.sql`, `scripts/migrate.mjs`, `.env.example`) is complete locally. Creating the Neon project, provisioning Netlify environment variables, deploying the site, and updating DNS records for `between.745482.xyz` are manual steps that have **not** been executed from this local workspace.

---

## 1. Prerequisites

- Node.js 20+ (developed with Node 24) and npm
- A Git repository host (GitHub/GitLab/Bitbucket) — remember to review before pushing
- A [Neon](https://neon.tech) account (free tier works for the hackathon)
- A [Netlify](https://www.netlify.com) account
- DNS management access for **`745482.xyz`** (e.g., Cloudflare or your registrar)

---

## 2. Create & Configure Neon PostgreSQL

1. Log in to Neon and click **New Project**.
2. Name it `between-production`, choose a region close to your Netlify Functions region (e.g., `us-east-1` / AWS US East), and select PostgreSQL 16+.
3. In the Neon dashboard, open **Connection Details** and copy the **pooled** connection string. It looks like:

```text
postgresql://<USER>:<PASSWORD>@<EP-HOST>.aws.neon.tech/neondb?sslmode=require
```

4. Keep this value private. Never commit it to Git or prefix it with `VITE_`.

---

## 3. Apply Database Migrations

From your local terminal (with Node installed):

```bash
npm install
cp .env.example .env
```

Edit `.env` and set `DATABASE_URL` to your Neon connection string, then run:

```bash
npm run db:migrate
```

Expected output:

```text
Applying 1 migration file(s) to Neon PostgreSQL...
→ 001_initial_schema.sql (...)
Migrations applied cleanly.
```

You can verify tables in the Neon SQL Editor:

```sql
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
SELECT count(*) FROM same_moment_prompts;
```

You should see `users`, `sessions`, `spaces`, `space_members`, `moments`, `same_moment_prompts`, `same_moment_sessions`, `same_moment_responses`, `memories`, `capsules`, and `shared_objects`, plus 8 default prompts.

---

## 4. Verify Local Development & Production Build

Run locally:

```bash
npm run dev
```

- Landing page: `http://localhost:5173/` and `http://localhost:5173/landing`
- Demo space (works with or without `DATABASE_URL`): `http://localhost:5173/app/demo`
- API health check: `http://localhost:5173/api/health`

Verify TypeScript and production bundle:

```bash
npm run typecheck
npm run build
```

This outputs static assets to `dist/` with no errors.

---

## 5. Configure Netlify

1. Push your branch to your remote Git repository when you are ready.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Select the `between` repository.
4. Confirm the build settings (Netlify automatically reads `netlify.toml`):
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`
5. Ensure Node version is 20 or newer (Netlify → **Site configuration → Environment variables** or add `NODE_VERSION=22` if needed).

### Redirects & SPA Routing

`netlify.toml` already defines the correct redirect precedence:

1. `/api/*` → `/.netlify/functions/api/:splat` (`status = 200`, `force = true`) — ensures API routes **never** fall through to `index.html`.
2. `/landing` → `/index.html` (`status = 200`).
3. `/*` → `/index.html` (`status = 200`) — allows direct loads of `/app`, `/app/demo`, `/app/demo/same-moment`, `/login`, `/signup`, etc.

---

## 6. Set Environment Variables in Netlify

Go to **Site configuration → Environment variables** and add:

| Variable | Value | Scope |
| --- | --- | --- |
| `DATABASE_URL` | Your Neon pooled connection string (`postgresql://...sslmode=require`) | Functions / Production |
| `APP_URL` | `https://between.745482.xyz` | Runtime |
| `NODE_ENV` | `production` | Functions *(optional; `netlify.toml` sets `NPM_FLAGS = "--include=dev"` so Vite and TypeScript still install during builds)* |
| `SPOTIFY_CLIENT_ID` | *(Optional)* Client ID from Spotify Developer Dashboard | Functions |
| `SPOTIFY_CLIENT_SECRET` | *(Optional)* Client Secret from Spotify Developer Dashboard | Functions |
| `SPOTIFY_REDIRECT_URI` | *(Optional)* `https://between.745482.xyz/api/spotify/callback` | Functions |
| `SPOTIFY_TOKEN_KEY` | *(Optional)* Random secret for AES-256-GCM token encryption at rest | Functions |

Do **not** set `VITE_DATABASE_URL`, `VITE_SPOTIFY_CLIENT_SECRET`, or expose any secret with a `VITE_` prefix.

### Spotify Developer App Setup (Optional)

1. Open the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and click **Create app**.
2. Add the exact **Redirect URI(s)**:
   - Production: `https://between.745482.xyz/api/spotify/callback`
   - Local dev: `http://127.0.0.1:5173/api/spotify/callback` (Spotify rejects `localhost` for new apps; open BETWEEN on `http://127.0.0.1:5173` in your browser so session and CSRF cookies match the callback host)
3. Under **User Management**, add both your Spotify email and your partner's Spotify email while the app is in Development Mode (Spotify requires allowlisting test users in dev mode).
4. Copy **Client ID** and **Client Secret** into `.env` (locally) and Netlify Environment Variables (production).
5. Run `npm run db:migrate` so all migrations (`001_initial_schema.sql`, `002_spotify_connections.sql`, `003_media_storage_and_account_cleanup.sql`) are applied.
6. Each partner signs into BETWEEN, opens `/app/settings`, and clicks **Connect Spotify**. The room will then show what your partner is currently playing (or their most recently played track).

---

## 7. Deploy & Smoke Test

Trigger a deploy (or redeploy after setting env vars) in Netlify. Once live on your `*.netlify.app` URL:

1. Visit `/api/health` — confirm JSON returns:
   ```json
   { "ok": true, "databaseConfigured": true, "demoAvailable": true }
   ```
   If you receive HTML instead of JSON, check the `/api/*` redirect rule in `netlify.toml`.
2. Visit `/` and `/landing` directly.
3. Visit `/app/demo/same-moment`, seal responses as Alex and Sam, reveal, and save to Memory Lane.
4. Create two real accounts via `/signup`, create a space on the first account, copy its invite code from `/app/settings`, and join from the second account (in a private/incognito window).
5. Verify Same Moment replies stay hidden until both real accounts seal and reveal.

---

## 8. Connect Custom Domain (`between.745482.xyz`)

1. In Netlify, go to **Domain management → Add a domain**.
2. Enter `between.745482.xyz` and confirm you own `745482.xyz`.
3. In your DNS provider (e.g., Cloudflare) for `745482.xyz`, create the following record:

| Type | Name | Target / Value | Proxy (Cloudflare) |
| --- | --- | --- | --- |
| `CNAME` | `between` | `<your-site-name>.netlify.app` | DNS only (grey cloud) while issuing TLS cert |

4. Wait for DNS propagation (usually a few minutes to an hour). You can check with:

```bash
dig +short between.745482.xyz
```

5. In Netlify → **Domain management → HTTPS**, verify the Let's Encrypt certificate is provisioned and **Force HTTPS** is enabled.
6. Confirm `https://between.745482.xyz/api/health` returns valid JSON and login cookies include `HttpOnly; SameSite=Lax; Secure`.

> If using Cloudflare proxy (orange cloud) after certificate issuance, set SSL/TLS mode to **Full (strict)** to avoid redirect loops.

---

## 9. Troubleshooting

| Symptom | Likely Cause | Fix |
| --- | --- | --- |
| `/api/health` returns HTML | SPA redirect intercepted API route | Verify `[[redirects]]` for `/api/*` is listed **first** with `force = true` in `netlify.toml` |
| `503 DATABASE_UNCONFIGURED` | `DATABASE_URL` missing on Netlify | Add `DATABASE_URL` in Netlify Environment Variables and trigger a **new deploy** |
| `401` after login in production | Cookie dropped over HTTP or missing `Secure` context | Access via `https://`, verify `APP_URL=https://between.745482.xyz` |
| `relation "users" does not exist` | Migrations not applied | Run `npm run db:migrate` against the production `DATABASE_URL` |
| Refreshing `/app/demo/same-moment` shows 404 | Missing SPA fallback | Ensure `/* -> /index.html` (`status = 200`) exists in `netlify.toml` |
| Neon connection timeout | Suspended free-tier branch or wrong pooler URL | Copy the pooled connection string with `?sslmode=require` from Neon |

---

## 10. Updating, Redeploying & Rollback

- **Code updates:** Merge to your deployment branch; Netlify rebuilds automatically.
- **Schema changes:** Add a new sequentially numbered file under `db/migrations/` (e.g., `002_add_feature.sql`), never edit an already-applied migration, and run `npm run db:migrate` before or during deploy.
- **Rollback:** In Netlify → **Deploys**, select the previous known-good deploy and click **Publish deploy**. Keep database migrations backward-compatible where possible so code rollbacks remain safe.
