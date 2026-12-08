# Architecture

Morrow is a mobile client plus a privileged API. Progression, inventory, and auth settle on the server; the Expo app renders state, queues a narrow set of offline mutations, and animates reward payloads.

## Overview

| Piece | Location | Role |
| --- | --- | --- |
| Client | Expo SDK ~58 / React Native; routes in `app/`; domain in `src/features/` | UI, offline drafts, celebration animation |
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

## Stack choices (as shipped)

| Layer | Library / tool | Notes |
| --- | --- | --- |
| Navigation | Expo Router | File routes under `app/`; typed routes experiment enabled |
| Styling | NativeWind 4 | Tokens in `src/theme/` |
| Server state | TanStack Query | Invalidation after reward RPCs |
| Client state | Zustand | Auth, offline queue, celebration bus, motion preference |
| Motion | Reanimated | Owl, reward burst, progress bars |
| Persistence | AsyncStorage / SecureStore | Drafts + queue vs session tokens |
| API framework | FastAPI + Uvicorn | OpenAPI at `/docs` |
| ORM | SQLAlchemy 2 async | `asyncpg` driver |
| Auth crypto | passlib/bcrypt + python-jose | See `backend/app/core/security.py` |

## Why the API owns currency

XP, coins, inventory, and completion ledgers must survive reinstalls and resist client tampering. Reward operations run in server transactions with idempotency keys (`transactions`, habit/goal/focus completion tables). The client reports success and animates from the returned payload; it does not invent balances.

Coded award examples (`backend/app/services/rewards.py` and related routers):

| Activity | XP / coins |
| --- | --- |
| Habit complete (easy / medium / hard) | 10/5 · 20/10 · 35/15 |
| Goal complete | 25 / 10 |
| Task complete | 15 / 5 |
| Focus finish | Scaled by minutes; under 60s → 0 |

Shop purchases debit `player_progress.coins` only. There is no IAP path in this repository.

## Auth

- Email/password register and login issue JWT access + refresh tokens (`/api/auth/*`).
- The Expo client stores the session in SecureStore (native) or localStorage (web) via `src/lib/api/client.ts`.
- Protected routes use `Authorization: Bearer <access_token>`. On 401, the client attempts `/api/auth/refresh`.
- Registration seeds profile, `player_progress`, skills, and an owl companion row.
- Password-reset and email-verify screens exist; those backend routes are not mounted yet.

```mermaid
sequenceDiagram
  participant App
  participant API
  participant DB
  App->>API: POST /api/auth/login
  API->>DB: lookup users + verify bcrypt
  API-->>App: access_token + refresh_token
  App->>App: SecureStore
  App->>API: GET /api/auth/me (Bearer)
  API-->>App: profile + progress + companion
```

## Mobile layering

| Path | Role |
| --- | --- |
| `app/` | Screens and navigators only |
| `src/features/*` | Hooks, API wrappers, domain components |
| `src/lib/api` | HTTP client, resource/RPC adapters |
| `src/providers` | QueryClient, auth, offline sync, progression host |
| `src/theme` | Palette, typography, motion preference |

Five root tabs: Home, Planner, Wellness, Companion, Profile. World exploration is reached from the compass, not a sixth tab.

## Offline behaviour

Task/journal drafts and a small mutation queue persist in AsyncStorage. Focus session IDs can survive process death (`focusPersist`). On reconnect, `NetSync` flushes queued `complete_habit`, `complete_goal`, and `create_task` work with idempotency keys. **Local storage is never the source of truth for coins or XP.**

## Product surfaces vs mounted API

| Surface | Status |
| --- | --- |
| Auth (core), habits, goals, focus, planner, shop, rewards, AI drafts/chat | End-to-end on FastAPI |
| Wellness persistence, world, achievements, challenges, groups, seasonal, companion memory CRUD | Mobile UI + client adapters; FastAPI / Alembic incomplete |

## Project layout

```
Morrow/
├── app/                 # Expo Router screens
├── src/                 # features, lib, providers, theme, components
├── backend/app/         # FastAPI routers, models, services
├── backend/alembic/     # Schema migrations
├── docs/                # This documentation set
├── tests/               # Bundle secrets, analytics, reward contracts
├── assets/              # Icons + splash
└── .github/workflows/   # android-apk.yml
```

## Cutover note

An earlier runtime used Supabase. The live path is FastAPI + Alembic. Historical SQL under `docs/archive/postgres-migrations/` documents a broader product schema that still informs some mobile screens; those tables and routes are not all present in the current Alembic revision.

Related: [DATABASE.md](DATABASE.md) · [API.md](API.md) · [GAME_LOOP.md](GAME_LOOP.md) · [SECURITY.md](SECURITY.md)
