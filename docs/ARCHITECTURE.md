# Architecture

## Overview

Morrow is a mobile client plus a privileged API:

- **Client:** Expo SDK ~58 / React Native, Expo Router under `app/`, domain logic under `src/features/`.
- **API:** FastAPI app in `backend/app/` (title `Morrow API`, version `0.1.0`).
- **Data:** Postgres via SQLAlchemy async + asyncpg. Schema changes ship through Alembic.
- **AI:** OpenAI is called only from FastAPI (`backend/app/routers/ai.py`). The mobile bundle never holds provider keys.

```
Mobile (Expo)  --HTTPS/HTTP-->  FastAPI  --SQL-->  Postgres
                                   |
                                   +--HTTP--> OpenAI (optional)
```

## Why the API owns currency

XP, coins, inventory, and completion ledgers must survive reinstalls and resist client tampering. Reward operations run in server transactions with idempotency keys (`transactions`, habit/goal/focus completion tables). The client reports success and animates from the returned payload; it does not invent balances.

## Auth

- Email/password register and login issue JWT access + refresh tokens (`/api/auth/*`).
- The Expo client stores the session in SecureStore (native) or localStorage (web) via `src/lib/api/client.ts`.
- Protected routes use `Authorization: Bearer <access_token>`. On 401, the client attempts `/api/auth/refresh`.

## Mobile layering

| Path | Role |
| --- | --- |
| `app/` | Screens and navigators only |
| `src/features/*` | Hooks, API wrappers, domain components |
| `src/lib/api` | HTTP client, resource/RPC adapters |
| `src/providers` | QueryClient, auth, offline sync, progression host |
| `src/theme` | Locked palette and typography tokens |

Five root tabs: Home, Planner, Wellness, Companion, Profile. World exploration is reached from the compass, not a sixth tab.

## Offline behaviour

Task/journal drafts and some mutation queues persist in AsyncStorage. Focus session IDs can survive process death. On reconnect, NetSync flushes queued work. **Local storage is never the source of truth for coins or XP.**

## Cutover note

An earlier runtime used Supabase. The live path is FastAPI + Alembic. Historical SQL under `docs/archive/postgres-migrations/` documents the broader product schema that still informs some mobile screens; those tables/routes are not all present in the current Alembic revision. See the root README roadmap.
