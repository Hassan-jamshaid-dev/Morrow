# Architecture

## Overview

Morrow is a mobile client plus a privileged API:

| Piece | Location | Role |
| --- | --- | --- |
| Client | Expo SDK ~58 / React Native, routes in `app/`, domain in `src/features/` | UI, offline drafts, celebration animation |
| API | FastAPI in `backend/app/` (`Morrow API` v0.1.0) | Auth, rewards, planner, shop, AI proxy |
| Data | Postgres via SQLAlchemy async + asyncpg | Source of truth for progression and inventory |
| Migrations | Alembic (`backend/alembic/`) | Schema ownership |
| AI | OpenAI from `backend/app/routers/ai.py` only | Companion and draft helpers; keys never in the bundle |

```mermaid
flowchart LR
  Mobile[Expo client] -->|HTTP + JWT| API[FastAPI]
  API -->|async SQL| PG[(Postgres)]
  API -->|optional HTTP| OAI[OpenAI]
```

## Why the API owns currency

XP, coins, inventory, and completion ledgers must survive reinstalls and resist client tampering. Reward operations run in server transactions with idempotency keys (`transactions`, habit/goal/focus completion tables). The client reports success and animates from the returned payload; it does not invent balances.

Coded award examples (see `backend/app/services/rewards.py` and related routers):

| Activity | XP / coins |
| --- | --- |
| Habit complete (easy / medium / hard) | 10/5 · 20/10 · 35/15 |
| Goal complete | 25 / 10 |
| Task complete | 15 / 5 |
| Focus finish | Scaled by minutes; under 60s → 0 |

Shop purchases debit `player_progress.coins` only. There is no IAP path.

## Auth

- Email/password register and login issue JWT access + refresh tokens (`/api/auth/*`).
- The Expo client stores the session in SecureStore (native) or localStorage (web) via `src/lib/api/client.ts`.
- Protected routes use `Authorization: Bearer <access_token>`. On 401, the client attempts `/api/auth/refresh`.
- Registration seeds profile, `player_progress`, skills, and an owl companion row.
- Password-reset and email-verify screens exist; those backend routes are not mounted yet.

## Mobile layering

| Path | Role |
| --- | --- |
| `app/` | Screens and navigators only |
| `src/features/*` | Hooks, API wrappers, domain components |
| `src/lib/api` | HTTP client, resource/RPC adapters |
| `src/providers` | QueryClient, auth, offline sync, progression host |
| `src/theme` | Palette and typography tokens |

Five root tabs: Home, Planner, Wellness, Companion, Profile. World exploration is reached from the compass, not a sixth tab.

## Offline behaviour

Task/journal drafts and a small mutation queue persist in AsyncStorage. Focus session IDs can survive process death. On reconnect, `NetSync` flushes queued `complete_habit`, `complete_goal`, and `create_task` work with idempotency keys. **Local storage is never the source of truth for coins or XP.**

## Product surfaces vs mounted API

| Surface | Status |
| --- | --- |
| Auth (core), habits, goals, focus, planner, shop, rewards, AI drafts/chat | End-to-end on FastAPI |
| Wellness persistence, world, achievements, challenges, groups, seasonal, companion memory CRUD | Mobile UI + client adapters; FastAPI / Alembic incomplete |

## Cutover note

An earlier runtime used Supabase. The live path is FastAPI + Alembic. Historical SQL under `docs/archive/postgres-migrations/` documents a broader product schema that still informs some mobile screens; those tables and routes are not all present in the current Alembic revision. See the root README roadmap.
