# between

**the transparent layer between two souls far apart.**

Somewhere between your day and theirs, there's a little space that belongs to both of you.

between is a private shared digital space for couples who cannot always be physically together. A place to leave little pieces of your day, discover each other's moments, create memories, and build something that belongs to both of you.

Messaging lets you talk to someone. between helps you share a life with them.

---

## The Problem

People can message each other all day and still miss the quiet texture of each other's everyday lives.

A photograph of the sky from a train window. A ridiculous thought on the walk home. A song that sounded like a rainy Sunday. A note that says nothing particularly urgent. Most of those disappear because chat threads reward speed and bury ordinary days under logistics.

## What between Does

between gives those small things somewhere calm to exist — without streaks, compatibility scores, read-receipt pressure, or manipulative reminders.

### Inside the space

- **Parallel Presence (Shared Moments):** Leave a photo, a handwritten-style note, a song link, or a quiet thought whenever it crosses your mind.
- **Same Moment:** Both of you receive the same prompt and answer apart. Neither reply is visible until both are sealed. Once revealed side by side, you can save the pairing to Memory Lane.
- **Time Capsules:** Seal a letter for a future date — a birthday, a rainy Sunday, or the end of a long week. The backend keeps the letter locked until that day arrives.
- **Memory Lane:** A chronological diary of saved moments, revealed Same Moment pairs, and keepsakes, with gentle filtering by type.
- **Our Little World:** A small shared shelf of illustrated keepsakes tied to actual memories and moments you have saved together.

## Why It's Different from Messaging

| Messaging apps | between |
| --- | --- |
| Built for fast replies and unread counts | Built for quiet presence, not availability |
| Conversations scroll away under logistics | Ordinary moments stay arranged like keepsakes |
| Every message asks for immediate attention | Nothing expires, nothing guilt-trips you |
| Public social patterns leak in | Strictly two people per private space |

## Trying the Hackathon Demo

You do not need two accounts or a live database to experience between.

1. Open `/landing` (or `/`) to read the premise.
2. Click **enter between** to visit `/app/demo`.
3. Explore the clearly labeled sample space for **Alex** and **Sam**.
4. Open **Same Moment**, seal an answer as **Alex**, switch to **Sam** using the demo switcher, seal the second answer, reveal both side by side, and save the pair to **Memory Lane**.
5. Reset the sample space anytime with **reset sample data**.

Seeded entries are clearly marked `sample` so newly created demo items remain distinct.

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router
- **Backend API:** Vercel Serverless Functions (`api/index.ts` → shared `server/api.ts` Web `Request`/`Response` handler)
- **Database:** Neon PostgreSQL (`@neondatabase/serverless`) with version-controlled SQL migrations
- **Auth:** Server-side `scrypt` password hashing and SHA-256 hashed HTTP-only sessions

## Project Status

Hackathon MVP — locally built and verified with a complete interactive demo (`/app/demo`), full Neon PostgreSQL schema, private Neon media storage, Spotify OAuth listening presence, server-side API handlers (`server/api.ts`), and Vercel deployment configuration (`vercel.json`). Live cloud database provisioning, Vercel project setup, Spotify credentials, and DNS configuration for `between.745482.xyz` are documented in `DEPLOYMENT.md`.

## unios (Private AI Relationship Coach)

Each user gets their own private **unios** side panel (bottom sheet on mobile) powered by the Gemini API (`@google/genai`, `gemini-4-hydrogen` + `gemini-3.5-flash-lite`).

- **No conversations stored on the server:** Every Gemini request passes `store: false`. Browser chat history stays in `localStorage` per user until cleared with **new chat**.
- **Allow save memory (default ON):** Users can toggle memory saving per chat, pick their coaching tone (`warm` / `balanced` / `direct`), inspect/delete saved notes, or wipe all memories in one click.
- **Strictly private:** `coach_memories` and `coach_preferences` are keyed by `user_id` only — never shared with a partner.
- **Optional room context:** Toggles let unios read recent shared Moments and *revealed* Same Moment pairs (never unrevealed replies or locked letters).
- **Setup:** Set `GEMINI_API_KEY` on Vercel / `.env` and run `npm run db:migrate` to apply `db/migrations/005_unios_coach.sql`. Daily quota defaults to 100 messages/day per user.

## Further Documentation

- [TECHNICAL.md](./TECHNICAL.md) — system architecture, database schema, API routes, auth, and security rules.
- [DEPLOYMENT.md](./DEPLOYMENT.md) — clean-environment guide for Neon, Vercel, Spotify, and `between.745482.xyz`.

:)
