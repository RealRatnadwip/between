# BETWEEN — Technical Reference

This document describes the actual architecture, code paths, database schema, and security boundaries of the BETWEEN repository.

---

## 1. System Architecture

BETWEEN runs as a Vite + React single-page application paired with a Vercel Serverless Function entrypoint (`api/index.ts`) that adapts Node requests to a shared TypeScript Web `Request`/`Response` router (`server/api.ts`) backed by Neon PostgreSQL. In local development, a custom Vite middleware plugin in `vite.config.ts` mounts the exact same `server/api.ts` handler at `/api/*`, keeping local and production behavior aligned.

```mermaid
flowchart LR
  Browser["Browser (React + Router)"]
  SPA["Static Assets / SPA (dist/)"]
  Demo["Demo Local Store (localStorage)"]
  API["Vercel Function (/api/* -> api/index.ts -> server/api.ts)"]
  Neon["Neon PostgreSQL (HTTP serverless)"]

  Browser -->|"Public & app routes"| SPA
  Browser -->|"/app/demo/*"| Demo
  Browser -->|"/api/* (credentials: include)"| API
  API -->|"Parameterized SQL"| Neon
```

---

## 2. Technology Choices

| Layer | Choice | Rationale |
| --- | --- | --- |
| UI | React 19 + TypeScript + Vite 6 | Fast dev loop, strict typing, minimal runtime overhead |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) | Custom theme tokens in `src/index.css` without heavy component kits |
| Routing | React Router v7 | Clean separation between public landing, auth, demo, and live app routes |
| Icons | `lucide-react` | Thin-stroke restrained iconography |
| API | Vercel Serverless Functions (`api/index.ts` → `server/api.ts`) | Zero-server hosting on Vercel with Web `Request`/`Response` |
| Database | Neon PostgreSQL via `@neondatabase/serverless` | Serverless HTTP driver; avoids exhausting TCP connections on function cold starts |
| Auth | `node:crypto` `scryptSync` + `sessions` table | No native bcrypt bindings; reliable on serverless Node runtimes |

---

## 3. Repository Structure

```text
between/
├── db/
│   └── migrations/
│       └── 001_initial_schema.sql   # Version-controlled PostgreSQL schema + prompt seeds
├── api/
│   └── index.ts                     # Vercel Node serverless adapter for /api/*
├── server/
│   ├── api.ts                       # Shared REST API router (Web Request/Response)
│   └── lib/
│       ├── auth.ts                  # Password hashing, sessions, cookies, membership checks
│       ├── db.ts                    # Neon client factory & cell endpoint config
│       ├── http.ts                  # JSON responses, UUID/text/URL validators
│       └── spotify.ts               # Spotify OAuth, AES-256-GCM encryption, playback sync
├── public/
│   ├── favicon.svg
│   └── images/                      # Editorial analog SVG plates (sky, tea, bookstore, mugs)
├── scripts/
│   └── migrate.mjs                  # Migration runner (npm run db:migrate)
├── src/
│   ├── components/
│   │   ├── AppShell.tsx             # Desktop sidebar + mobile bottom navigation + demo bar
│   │   ├── BrandMark.tsx            # Overlapping-circle mark & wordmark
│   │   ├── KeepsakeIllustration.tsx # Hand-drawn SVG objects for Our Little World
│   │   ├── MomentCard.tsx           # Photo print, handwritten note, song slip card
│   │   └── views/                   # Shared feature views used by both Live & Demo apps
│   │       ├── HomeView.tsx
│   │       ├── MomentsView.tsx
│   │       ├── SameMomentView.tsx
│   │       ├── MemoriesView.tsx
│   │       ├── CapsulesView.tsx
│   │       ├── OurWorldView.tsx
│   │       └── SettingsView.tsx
│   ├── lib/
│   │   ├── api.ts                   # Typed frontend fetch client
│   │   ├── demoStore.ts             # Resettable localStorage store + privacy projections
│   │   └── format.ts                # Dates, relative timestamps, safe URL check
│   ├── pages/
│   │   ├── LandingPage.tsx          # Public editorial landing page
│   │   ├── AuthPages.tsx            # /login and /signup
│   │   ├── DemoAppPage.tsx          # /app/demo/* container
│   │   ├── LiveAppPage.tsx          # /app/* authenticated container + space onboarding
│   │   └── NotFoundPage.tsx         # 404 page
│   ├── types/between.ts             # Shared TypeScript interfaces
│   ├── App.tsx                      # Route definitions
│   ├── index.css                    # Design tokens & paper/tracing-sheet utilities
│   └── main.tsx                     # React entry point
├── vercel.json                      # Build, API rewrite precedence, security headers
├── vite.config.ts                   # Vite config + /api/* dev middleware
├── README.md
├── TECHNICAL.md
└── DEPLOYMENT.md
```

---

## 4. Routing Structure

| Route | Component | Access | Notes |
| --- | --- | --- | --- |
| `/` | `LandingPage` | Public | Root serves the public landing experience |
| `/landing` | `LandingPage` | Public | Direct canonical landing route |
| `/login` | `AuthPage` (`mode="login"`) | Public | Shows notice if `DATABASE_URL` is absent; auto-joins room if `?invite=CODE` is present |
| `/signup` | `AuthPage` (`mode="signup"`) | Public | Creates account, sets session cookie, auto-joins invited room if `?invite=CODE` is present |
| `/join/:code` | `JoinSpacePage` | Public | Safe invite preview showing room name + creator name; persists pending invite across auth and sends straight into `/app` |
| `/app/demo/*` | `DemoAppPage` | Public | Sample space (`Alex` & `Sam`) backed by `localStorage` |
| `/app` | `LiveAppPage` → `HomeView` | Auth required | Redirects to `/login?next=/app` if 401 |
| `/app/moments` | `MomentsView` | Auth required | Shared moments feed and composer |
| `/app/same-moment` | `SameMomentView` | Auth required | Prompt sessions, sealed answers, reveal |
| `/app/memories` | `MemoriesView` | Auth required | Chronological Memory Lane |
| `/app/capsules` | `CapsulesView` | Auth required | Date-locked time capsules |
| `/app/our-world` | `OurWorldView` | Auth required | Keepsake shelf linked to moments/memories |
| `/app/settings` | `SettingsView` | Auth required | Identity, invite code, members, sign out |
| `*` | `NotFoundPage` | Public | Designed 404 fallback |

---

## 5. Database Schema & Relationships

Defined in `db/migrations/001_initial_schema.sql`. Applied via `npm run db:migrate`.

```mermaid
erDiagram
  users ||--o{ sessions : owns
  users ||--o{ space_members : joins
  spaces ||--o{ space_members : contains
  spaces ||--o{ moments : holds
  users ||--o{ moments : authors
  spaces ||--o{ same_moment_sessions : hosts
  same_moment_prompts ||--o{ same_moment_sessions : seeds
  same_moment_sessions ||--o{ same_moment_responses : collects
  users ||--o{ same_moment_responses : seals
  spaces ||--o{ memories : archives
  spaces ||--o{ capsules : stores
  users ||--o{ capsules : writes
  spaces ||--o{ shared_objects : displays
  memories ||--o{ shared_objects : linked_from
  moments ||--o{ shared_objects : linked_from
```

Key constraints:
- `users.email` is unique and normalized lowercase.
- `sessions.token_hash` stores a SHA-256 digest of the random cookie token (never the plaintext token).
- `space_members` has `UNIQUE (space_id, user_id)`. Joining enforces a maximum of **2 members** in `POST /api/spaces/join`.
- `same_moment_responses` has `UNIQUE (session_id, author_id)` so each partner seals one answer per prompt session.
- `moments.kind`, `same_moment_sessions.status`, and `memories.source_type` are constrained with SQL `CHECK` clauses.
- Eight default prompts are seeded into `same_moment_prompts` idempotently (`ON CONFLICT DO NOTHING`).

---

## 6. Authentication Flow

```mermaid
sequenceDiagram
  participant C as Browser
  participant A as /api/auth/*
  participant DB as Neon PostgreSQL

  C->>A: POST /api/auth/signup or /login
  A->>DB: Lookup / insert user (scrypt salt:hash)
  A->>A: Verify password with timingSafeEqual
  A->>DB: INSERT sessions (sha256(token), expires_at)
  A-->>C: 200/201 + Set-Cookie: between_session (HttpOnly, SameSite=Lax, Secure on HTTPS)
  C->>A: GET /api/space/overview (with cookie)
  A->>DB: Join sessions + users where expires_at > NOW()
  A-->>C: 200 SpaceOverviewPayload (or 401)
```

---

## 7. Same Moment Privacy & Reveal Flow

The server guarantees neither partner can inspect the other's reply prematurely.

```mermaid
sequenceDiagram
  participant A as Partner A
  participant B as Partner B
  participant API as /api/same-moment/*
  participant DB as Neon PostgreSQL

  A->>API: POST /sessions/:id/respond
  API->>DB: Upsert response (status stays 'open')
  B->>API: GET /space/overview
  API-->>B: Partner A shown as { submitted: true, body: null }
  B->>API: POST /sessions/:id/respond
  API->>DB: Upsert response (count == 2 -> status = 'ready')
  A->>API: POST /sessions/:id/reveal
  API->>DB: Verify >=2 distinct authors, set status = 'revealed'
  API-->>A: Both response bodies returned
  A->>API: POST /sessions/:id/save-memory
  API->>DB: Insert paired memory record
```

`demoStore.ts` mirrors this exact projection in `projectDemoSessions()` so judges see genuine sealing in `/app/demo/same-moment`.

---

## 8. API Routes

All routes are served by `api/index.ts` → `server/api.ts` under `/api/*` with `Cache-Control: no-store`.

| Method | Path | Auth | Behavior |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `{ ok, databaseConfigured, demoAvailable }` |
| `POST` | `/api/auth/signup` | Public | Creates user and sets session cookie (rate limited) |
| `POST` | `/api/auth/login` | Public | Verifies credentials and sets session cookie (rate limited) |
| `POST` | `/api/auth/logout` | Public | Deletes session row and clears cookie |
| `GET` | `/api/auth/me` | Required | Returns current user and space summary |
| `GET` | `/api/space/overview` | Required | Returns user, space, moments, prompts, sessions, memories, capsules, objects |
| `GET` | `/api/spaces/invite/:code` | Public | Safe invite preview (`spaceName`, `creatorName`, `memberCount`, `isFull`) |
| `POST` | `/api/spaces` | Required | Creates space, unique invite code, creator membership, and starter prompt |
| `PATCH` | `/api/spaces` | Required | Renames the viewer's shared room |
| `PATCH` | `/api/spaces/partner-nickname` | Required | Sets or clears the partner's nickname (`user_id <> caller`); users cannot set their own nickname |
| `POST` | `/api/spaces/join` | Required | Joins space by invite code (enforces max 2 members; idempotent if already in same room) |
| `DELETE` | `/api/spaces` | Required | Deletes the viewer's shared room and cascades all moments, media, diary, letters, and objects |
| `PATCH` | `/api/account/timezone` | Required | Validates IANA timezone and updates `users.timezone` |
| `DELETE` | `/api/account` | Required | Verifies password, transfers ownership or deletes empty room, deletes user, clears session |
| `POST` | `/api/media` | Required | Validates image MIME + magic bytes (max 2 MB) and stores binary `BYTEA` privately in `media_files` |
| `GET` | `/api/media/:id` | Required | Verifies `space_members` access and streams private binary image with `nosniff` |
| `POST` | `/api/moments` | Required | Creates a `text`, `note`, `photo`, or `song` moment |
| `POST` | `/api/moments/:id/save-memory` | Required | Copies moment into `memories` (verifies space membership) |
| `POST` | `/api/same-moment/sessions` | Required | Starts a prompt session from seed list or custom prompt |
| `POST` | `/api/same-moment/sessions/:id/respond` | Required | Upserts viewer's sealed answer; promotes to `ready` when 2 distinct authors exist |
| `POST` | `/api/same-moment/sessions/:id/reveal` | Required | Flips session to `revealed` only when 2 distinct responses exist |
| `POST` | `/api/same-moment/sessions/:id/save-memory` | Required | Saves revealed pair to `memories` |
| `POST` | `/api/capsules` | Required | Creates date-locked capsule |
| `POST` | `/api/capsules/:id/open` | Required | Marks capsule opened only if `NOW() >= open_at` (otherwise `403`) |
| `POST` | `/api/shared-objects` | Required | Adds a keepsake object to `shared_objects` |
| `DELETE` | `/api/shared-objects/:id` | Required | Removes a keepsake object from the viewer's shared shelf |
| `GET` | `/api/spotify/status` | Required | Returns `{ configured, redirectUri, selfConnected, partnerConnected }` |
| `GET` | `/api/spotify/connect` | Required | Sets CSRF `state` cookie and redirects to Spotify OAuth authorize URL |
| `GET` | `/api/spotify/callback` | Required | Verifies state, exchanges code, encrypts tokens (`AES-256-GCM`), saves snapshot |
| `GET` | `/api/spotify/listening` | Required | Returns both partners' live/last-played track (20s cache cooldown, auto token refresh) |
| `POST` | `/api/spotify/disconnect` | Required | Deletes viewer's row from `spotify_connections` |

---

## 9. Environment Variables

See `.env.example`.

- `DATABASE_URL` (**required for live accounts**, server-side only; never prefix with `VITE_`).
- `APP_URL` (optional; documents the canonical origin, e.g. `https://between.745482.xyz`).
- `NODE_ENV` (`development` locally; do not force during Vercel dependency install).
- `MEDIA_STORAGE_*` (optional placeholders for future external object storage).
- `AI_PROVIDER_API_KEY` (optional placeholder; **not used** in the MVP).

---

## 10. Media Storage & AI Status

- **Media storage:** Direct photo uploads are resized client-side (`src/lib/imagePrep.ts`, max 1400px JPEG) and stored privately inside Neon PostgreSQL `media_files` (`BYTEA`, max 2 MB, magic-byte checked) with server-side space membership enforcement on every `GET /api/media/:id`. Moments also still accept validated `http(s)` image URLs or the four curated plates in `/images/*.jpg`.
- **AI integration:** None is wired into the MVP. All Same Moment prompts come from the seeded `same_moment_prompts` table and custom partner prompts, so the product runs deterministically without any AI API.

---

## 11. Security Considerations

- **Parameterized SQL:** All queries in `server/api.ts` use Neon tagged-template parameterization.
- **Authorization:** Every mutation/read scoped by an ID checks `verifySpaceMembership(sql, spaceId, user.id)` server-side.
- **Time-lock enforcement:** Locked capsules return `body: null` to non-authors, and `POST /api/capsules/:id/open` returns `403` when `open_at > NOW()`.
- **Same Moment secrecy:** Unrevealed partner responses return `body: null`.
- **Safe URL rendering:** `validateOptionalUrl()` on the server and `isSafeExternalUrl()` on the client reject `javascript:` and `data:` URLs.
- **HTTP security headers:** Set in `vercel.json` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` on `/api/*`).
- **Rate limiting:** Best-effort in-memory sliding window on `/auth/signup` and `/auth/login`. Because serverless instances do not share memory, replace with Upstash Redis or edge rate limiting if traffic grows.

---

## 12. Local Development

```bash
npm install
cp .env.example .env      # Optional: add Neon DATABASE_URL for live auth/spaces
npm run db:migrate        # Required only when DATABASE_URL is configured
npm run dev               # Runs Vite + local /api/* middleware at http://localhost:5173
```

Type-check and build:

```bash
npm run typecheck
npm run build
```

---

## 13. Known Limitations & Future Work

- **Direct image upload** is not yet implemented; moments use curated local plates or HTTPS URLs.
- **Voice notes** are intentionally deferred past the hackathon MVP.
- **Atomic concurrency** on `POST /api/spaces/join` uses a count check followed by `INSERT`; a database trigger or serializable transaction should be added before large-scale production use.
- **Space invite regeneration, account deletion, and password reset** flows are not yet built.
- **Live updates** use explicit refresh/action responses rather than WebSockets or polling, fitting the quiet non-chat philosophy.
