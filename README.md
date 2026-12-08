<p align="center">
  <img src="assets/branding/morrow-hero.png" alt="Morrow — owl in a purple cape with floating castle" width="420" />
</p>

<h1 align="center">Morrow</h1>

<p align="center"><strong>Soft progress for hard days.</strong></p>

<p align="center">
  An Android-first productivity companion for students and young adults:<br />
  plan the work, keep the habits, earn XP and coins for real effort,<br />
  and talk with an owl that never punishes rest.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-A9B99A?style=flat-square" alt="MIT License" /></a>
  <a href="https://github.com/Hassan-jamshaid-dev/Morrow/tree/development"><img src="https://img.shields.io/badge/branch-development-8C9FC5?style=flat-square" alt="development branch" /></a>
  <a href="package.json"><img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=flat-square&logo=expo" alt="Expo SDK 58" /></a>
  <a href="backend/app/main.py"><img src="https://img.shields.io/badge/API-FastAPI%200.1.0-009688?style=flat-square" alt="FastAPI 0.1.0" /></a>
  <a href=".github/workflows/android-apk.yml"><img src="https://img.shields.io/badge/CI-Android%20APK-D9A77E?style=flat-square" alt="Android APK CI" /></a>
</p>

<p align="center">
  <em>Free. Earn-only shop. No subscriptions. No pay-to-win.</em>
</p>

---

## Table of contents

1. [What is Morrow?](#what-is-morrow)
2. [Product philosophy](#product-philosophy)
3. [Features](#features)
4. [Visual gallery](#visual-gallery)
5. [Architecture](#architecture)
6. [Economy engineering](#economy-engineering)
7. [Database](#database)
8. [API](#api)
9. [Security & privacy](#security--privacy)
10. [Getting started](#getting-started)
11. [Deploy & CI](#deploy--ci)
12. [Testing, development & contributing](#testing-development--contributing)
13. [Roadmap](#roadmap)
14. [Credits & license](#credits--license)
15. [Docs index](#docs-index)

---

## What is Morrow?

Morrow combines a planner, habit loop, focus timer, and earn-only cosmetic shop around a single companion owl. Completing habits, goals, focus sessions, and tasks awards XP and coins through **FastAPI** with **idempotency keys** so retries cannot double-pay. Levels and balances live in Postgres (`player_progress`); the Expo app never mints currency locally.

| Layer | Live path |
| --- | --- |
| Mobile | Expo SDK ~58, React Native, TypeScript, Expo Router (`app/`) |
| API | FastAPI (`Morrow API` v0.1.0) + Uvicorn |
| Data | Postgres 16 + Alembic (`backend/alembic/`) |
| AI | OpenAI HTTP API from FastAPI only (`/api/ai/*`) |

> Effort earns once on the server. Mood never pays out. Cosmetics cost coins you earned.

An earlier stack used Supabase. The live path is FastAPI + Alembic. Historical SQL under [`docs/archive/`](docs/archive/README.md) is **reference only**.

---

## Product philosophy

Morrow is built for people who want progress without pressure.

| Principle | How it shows up in this repo |
| --- | --- |
| Students & young adults first | Planner subjects/tasks, habits, goals, focus sessions, study-plan drafts |
| Soft companion | Owl on Home, Companion, Shop, and Profile — inactivity does not harm it |
| Wellness is private | Check-ins and journals are **not** reward surfaces (by product design) |
| Free forever (current product) | No subscription product, IAP, or paid XP in the codebase |
| Earn-only shop | Cosmetics cost coins from effort activities (`/api/shop`) |
| Server authority | XP, coins, inventory, and completion ledgers settle in Postgres transactions |

The owl is central presence, not a guilt meter. It celebrates effort; it does not suffer from rest.

---

## Features

Status legend: **Live** = FastAPI router + mobile path working end-to-end · **Partial** = mobile UI / drafts ahead of mounted API · **On-device** = no server required.

### Auth & onboarding — Live (core)

| | |
| --- | --- |
| **Frontend** | `app/(auth)/*`, `app/(onboarding)/*`, `src/features/auth/`, `src/features/onboarding/` |
| **Backend** | `backend/app/routers/auth.py` → `/api/auth/*` |
| **Status** | Register, login, refresh, `/me`, onboarding, account delete are live |

Registration seeds `profiles`, `player_progress`, skills (`knowledge`, `focus`, `balance`, `personal_growth`), and an owl `companion_profiles` row. Password-forgot / reset / email-verify **screens exist**; those API routes are **not mounted** yet.

### Planner (subjects & tasks) — Live

| | |
| --- | --- |
| **Frontend** | `app/(tabs)/planner.tsx`, `app/planner/*`, `src/features/planner/` |
| **Backend** | `backend/app/routers/planner.py` → `/api/subjects`, `/api/tasks` |
| **Status** | CRUD live; completing a task awards **15 XP / 5 coins** once |

### Habits — Live

| | |
| --- | --- |
| **Frontend** | `app/habits/*`, `src/features/habits/` |
| **Backend** | `backend/app/routers/habits.py` → `/api/habits` |
| **Status** | CRUD + scheduled completion with unique day + idempotency keys |

Difficulty awards (from `habit_reward_for_difficulty`):

| Difficulty | XP | Coins |
| --- | ---: | ---: |
| easy | 10 | 5 |
| medium | 20 | 10 |
| hard | 35 | 15 |

### Goals — Live

| | |
| --- | --- |
| **Frontend** | `app/goals/*`, `src/features/goals/` |
| **Backend** | `backend/app/routers/goals.py` → `/api/goals` |
| **Status** | CRUD + period completion (**25 XP / 10 coins**) |

Period keys follow cadence (`daily` / `weekly` / monthly) via `goal_period_key` in `backend/app/services/rewards.py`.

### Focus — Live

| | |
| --- | --- |
| **Frontend** | `app/focus/*`, `src/features/focus/`, offline session id in `src/features/offline/focusPersist.ts` |
| **Backend** | `backend/app/routers/focus.py` → `/api/focus` |
| **Status** | Start / pause / resume / finish / cancel live |

Finish rewards (`focus_reward_for_elapsed`): under **60 seconds → 0**; otherwise XP = minutes (capped 120), coins = minutes÷2 (capped 60). Session IDs can survive process death locally; rewards still settle on the server.

### XP, coins & levels — Live

| | |
| --- | --- |
| **Frontend** | `src/features/progression/*`, `src/features/progress/levels.ts` |
| **Backend** | `player_progress` + `transactions` via `award_activity_reward` |
| **Status** | Server-owned; client animates from reward payloads only |

Level curve: `needed = 100 + 25 × (level − 1)`, levels capped at **500**. See [Economy engineering](#economy-engineering).

### Shop (earn-only) — Live

| | |
| --- | --- |
| **Frontend** | `app/shop/*`, `src/features/shop/` |
| **Backend** | `backend/app/routers/shop.py` → `/api/shop` |
| **Status** | Catalog, purchase, equip / unequip; **no IAP** |

Seed cosmetics (boot seed in `backend/app/main.py`):

| Item | Slot | Coins |
| --- | --- | ---: |
| Basic Hat | accessory | 100 |
| Cozy Scarf | accessory | 150 |
| Scholar Glasses | accessory | 200 |
| Special Outfit | outfit | 300 |
| Room Background | background | 400 |
| Special Environment | background | 700 |

### Owl AI companion — Live (when keyed)

| | |
| --- | --- |
| **Frontend** | `app/(tabs)/companion.tsx`, `app/companion/*`, `src/features/companion/`, `AnimatedOwl` |
| **Backend** | `backend/app/routers/ai.py` → `/api/ai/*` |
| **Status** | Chat + draft helpers when `OPENAI_API_KEY` is set; **0 XP / 0 coins** |

| Route | Purpose |
| --- | --- |
| `POST /api/ai/companion-chat` | Owl chat; hard safety replies for distress / harm |
| `POST /api/ai/habit-suggestions` | Draft habits (`requires_approval`) |
| `POST /api/ai/study-plan` | Draft study plan (`requires_approval`) |
| `POST /api/ai/reflection-prompt` | Gentle journal prompt |

Rate limit: **20 requests / minute / user** (in-memory). Provider keys never ship in the Expo bundle. Companion **memory CRUD** screens exist; `/api/companion/*` is **not** mounted.

### Wellness — Partial (+ breathe on-device)

| | |
| --- | --- |
| **Frontend** | `app/(tabs)/wellness.tsx`, `app/wellness/*`, `src/features/wellness/` |
| **Backend** | No wellness router mounted on FastAPI |
| **Status** | UI + AsyncStorage drafts; breathe exercise is fully on-device |

Mood / journal never grant XP or coins by design. Persistence APIs and Alembic tables for check-ins/journals are **not** in the current schema.

### Worlds & achievements — Partial (UI ahead of API)

| Surface | Frontend | Backend |
| --- | --- | --- |
| World / compass | `app/world/*`, `src/features/world/` | No world router / tables in Alembic |
| Achievements | `app/achievements/*` | Not mounted |
| Soft challenges | `app/challenges/*` | Not mounted |
| Study groups | `app/groups/*` | Not mounted |
| Seasonal events | `app/events/*`, `src/features/seasonal/` | Not mounted |

Treat these as **planned product surfaces** with client adapters that will fail against the current API until ported. Historical world/achievement SQL lives under [`docs/archive/`](docs/archive/README.md) as reference only.

### Offline — Live (narrow queue)

| | |
| --- | --- |
| **Frontend** | `src/features/offline/` (`mutationQueue`, `NetSync`, drafts, focus persist) |
| **Backend** | Same live endpoints; idempotency keys on replay |
| **Status** | Queue can replay `complete_habit`, `complete_goal`, `create_task` |

Local storage is **never** the source of truth for coins or XP.

---

## Visual gallery

Product screenshots are **not** in the repository yet. Shipping brand assets today:

| Asset | Path |
| --- | --- |
| README hero | [`assets/branding/morrow-hero.png`](assets/branding/morrow-hero.png) |
| App icon | [`assets/icon.png`](assets/icon.png) |
| Splash | [`assets/splash-icon.png`](assets/splash-icon.png) |
| Adaptive icons | `assets/android-icon-*.png` |
| Web favicon | [`assets/favicon.png`](assets/favicon.png) |

### Screens to capture (recommended)

When recording store / README media, prefer these live flows:

1. Home — owl nest + progress strip  
2. Planner — subjects / tasks  
3. Habit complete → reward burst  
4. Focus active session  
5. Shop catalog + equip on owl  
6. Companion chat  
7. Onboarding first-run  
8. Goals calendar  

Optional (UI-ahead-of-API): Wellness breathe, World compass — label clearly as preview.

---

## Architecture

```mermaid
flowchart LR
  subgraph client [Expo / React Native]
    Routes["app/ routes"]
    Features["src/features/*"]
    Query[TanStack Query]
    Zustand[Zustand + AsyncStorage]
    Motion[Reanimated + NativeWind]
  end
  subgraph api [FastAPI]
    Routers["/api/* + /health"]
    RewardsSvc["services/rewards.py"]
  end
  subgraph data [Postgres]
    DB[(player_progress, ledgers, catalog)]
  end
  subgraph ai [OpenAI]
    Models[Optional /api/ai]
  end
  Routes --> Features
  Features --> Query
  Features --> Zustand
  Features --> Motion
  Features -->|"EXPO_PUBLIC_API_URL\nJWT access/refresh"| Routers
  Routers --> RewardsSvc
  RewardsSvc -->|SQLAlchemy async / asyncpg| DB
  Routers -->|server-side only| Models
```

| Concern | Choice in this repo |
| --- | --- |
| Navigation | Expo Router (`app/`), five tabs: Home, Planner, Wellness, Companion, Profile |
| Styling | NativeWind 4 + tokens in `src/theme/` |
| Client data | TanStack Query, Zustand, AsyncStorage / SecureStore |
| Motion | React Native Reanimated (`AnimatedOwl`, `RewardBurst`, …) |
| Backend | FastAPI, SQLAlchemy async, Alembic |
| AI | OpenAI via backend only |

Deeper notes: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

### Request flows (from real code)

```mermaid
sequenceDiagram
  participant App as Expo app
  participant API as FastAPI
  participant DB as Postgres

  Note over App,DB: Auth
  App->>API: POST /api/auth/register
  API->>DB: users + profile + progress + skills + owl
  API-->>App: access_token + refresh_token
  App->>App: SecureStore session

  Note over App,DB: Habit complete
  App->>API: POST /api/habits/{id}/complete + idempotency_key
  API->>DB: FOR UPDATE player_progress
  API->>DB: habit_completions + transactions
  API-->>App: xp_delta, coin_delta, level, coins
  App->>App: useProgressionFeedback → RewardBurst

  Note over App,DB: Shop purchase
  App->>API: POST /api/shop/purchase
  API->>DB: debit coins + inventory + transaction
  API-->>App: coins_spent, coins

  Note over App,DB: Companion chat
  App->>API: POST /api/ai/companion-chat
  API->>API: safety check / rate limit
  opt OpenAI configured
    API->>API: OpenAI Responses API
  end
  API-->>App: messages + xp_awarded 0
```

---

## Economy engineering

Currency is a **server transaction**, not a client counter.

### Curve & caps (real formulas)

From `backend/app/services/rewards.py` (mirrored for UI bars in `src/features/progress/levels.ts`):

| Rule | Implementation |
| --- | --- |
| XP to advance from level `L` | `100 + 25 × (L − 1)` |
| Max level | **500** (`level_from_total_xp`) |
| Habit | 10/5, 20/10, 35/15 by difficulty |
| Goal complete | 25 XP / 10 coins |
| Task complete | 15 XP / 5 coins |
| Focus | 0 if &lt; 60s; else XP ≤ 120, coins ≤ 60 |
| Skills | Same curve on `skills.xp` / `skills.level` |
| Shop | Debits `player_progress.coins` only (negative `coin_delta`) |

### Server authority

1. Row lock: `SELECT … FROM player_progress … FOR UPDATE`  
2. Ledger insert into `transactions` with **unique** `idempotency_key`  
3. On conflict / prior key → return duplicate payload (same deltas, current balances)  
4. Else mutate `total_xp`, `coins`, recompute `level`, optionally bump skill XP  
5. Commit; client parses payload and animates

### Reward pipeline

```mermaid
flowchart TD
  A[Effort action in app] --> B{Online?}
  B -->|No| Q[mutationQueue + idempotency key]
  B -->|Yes| C[FastAPI router]
  Q -->|NetSync flush| C
  C --> D[award_activity_reward / shop purchase]
  D --> E{idempotency_key seen?}
  E -->|Yes| F[duplicate: true — no double pay]
  E -->|No| G[Transaction row + update player_progress]
  F --> H[JSON reward payload]
  G --> H
  H --> I[useProgressionFeedback.report]
  I --> J[invalidateProgressionQueries]
  I --> K[parseRewardResult]
  K --> L[celebrationBus]
  L --> M[ProgressionHost RewardBurst + owl mood]
  M --> N[HomeProgressStrip refetch]
```

Full write-up: [`docs/GAME_LOOP.md`](docs/GAME_LOOP.md).

> Note: `POST /api/rewards/award` accepts caller-supplied XP/coins for an authenticated user. Prefer domain routers (habits/goals/focus/tasks) for product awards; see [`docs/SECURITY.md`](docs/SECURITY.md).

---

## Database

Runtime schema is owned by Alembic: [`backend/alembic/versions/001_initial_schema.py`](backend/alembic/versions/001_initial_schema.py).

Core tables include: `users`, `profiles`, `player_progress`, `companion_profiles`, `skills`, `subjects`, `tasks`, `task_subtasks`, `habits`, `habit_completions`, `goals`, `goal_completions`, `focus_sessions`, `transactions`, `shop_items`, `inventory`.

Model/ER detail: **[`docs/DATABASE.md`](docs/DATABASE.md)**.

---

## API

Interactive docs when the API is running:

| Resource | URL |
| --- | --- |
| Swagger UI | `http://127.0.0.1:8000/docs` |
| OpenAPI JSON | `http://127.0.0.1:8000/openapi.json` |
| ReDoc | `http://127.0.0.1:8000/redoc` |
| Health | `GET /health` → `{ "status": "ok" }` |

Mounted prefixes today: `/api/auth`, `/api/rewards`, `/api/habits`, `/api/focus`, `/api/shop`, `/api/goals`, `/api/subjects`, `/api/tasks`, `/api/ai`.

### Quick examples (real routes)

```bash
# Register
curl -s -X POST http://127.0.0.1:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"you@example.com\",\"password\":\"a-long-password\"}"

# Login → save access_token
curl -s -X POST http://127.0.0.1:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"you@example.com\",\"password\":\"a-long-password\"}"

# Complete a habit (Bearer required)
curl -s -X POST "http://127.0.0.1:8000/api/habits/$HABIT_ID/complete" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d "{\"completion_date\":\"2026-05-08\",\"idempotency_key\":\"habit:$HABIT_ID:2026-05-08\"}"

# Purchase a shop item
curl -s -X POST http://127.0.0.1:8000/api/shop/purchase \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d "{\"item_id\":\"basic_hat\"}"
```

Full route map: [`docs/API.md`](docs/API.md). Treat live `/docs` as the source of truth for a running server.

---

## Security & privacy

Documented from **implemented** behavior only — see [`docs/SECURITY.md`](docs/SECURITY.md).

| Topic | What the code does |
| --- | --- |
| Auth | bcrypt password hashes; JWT access + refresh (`python-jose`) |
| Session storage | SecureStore on native; localStorage on web |
| Secrets | `DATABASE_URL`, `JWT_SECRET`, `OPENAI_API_KEY` stay server-side |
| Bundle hygiene | `npm run test:security` fails on leaked-looking secrets in app sources |
| Analytics | `src/lib/analytics.ts` scrubs journal/mood/message-like keys |
| AI | Rate limit 20/min/user; hard-coded distress/harm replies; keys not in Expo env |
| Account | `DELETE /api/auth/account` cascades user data |
| Wellness | Product stance: mood is not a payout surface |

No third-party SOC2 / penetration-test claims are made here.

---

## Getting started

### Prerequisites

- Node.js **20+** and npm (`package-lock.json`)
- Python **3.11+** (Docker image uses **3.12**)
- Docker (local Postgres via `docker-compose.yml`)
- Android emulator or device; **JDK 17** for local Gradle APK builds

### 1. Clone and install

**Windows (PowerShell)**

```powershell
git clone https://github.com/Hassan-jamshaid-dev/Morrow.git
cd Morrow
git checkout development
npm install
# If peer dependency conflicts appear:
npm install --legacy-peer-deps
```

**macOS / Linux**

```bash
git clone https://github.com/Hassan-jamshaid-dev/Morrow.git
cd Morrow
git checkout development
npm install
# npm install --legacy-peer-deps   # if needed
```

### 2. Environment

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

| File | Purpose |
| --- | --- |
| [`.env.example`](.env.example) | `EXPO_PUBLIC_API_URL` only (public) |
| [`backend/.env.example`](backend/.env.example) | `DATABASE_URL`, `JWT_SECRET`, OpenAI, CORS |

Never put `DATABASE_URL`, `JWT_SECRET`, or `OPENAI_API_KEY` in the Expo public env.

### 3. Postgres + Alembic + API

```bash
docker compose up -d db

cd backend
python -m venv .venv
```

```powershell
# Windows
.\.venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

```bash
# macOS / Linux
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Compose defaults: user/password/db `morrow`, port `5432`. On API boot, missing shop catalog rows are seeded.

### 4. Expo

| Target | Typical `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Android emulator → host API | `http://10.0.2.2:8000` |
| Physical device on LAN | `http://<host-lan-ip>:8000` |
| Deployed API | `https://<your-api-host>` |

```bash
npm start
# or
npm run android
```

After adding native modules, prefer a development build (`npx expo run:android`) over Expo Go alone — see [`AGENTS.md`](AGENTS.md).

### Common errors

| Symptom | Likely fix |
| --- | --- |
| App cannot reach API on emulator | Use `http://10.0.2.2:8000`, not `127.0.0.1` |
| Device cannot reach API | LAN IP + same Wi‑Fi; allow firewall on port 8000 |
| `AI is not configured` (503) | Set `OPENAI_API_KEY` in `backend/.env` |
| Empty shop / missing tables | Run `alembic upgrade head` then restart Uvicorn |
| Peer dependency conflicts on install | `npm install --legacy-peer-deps` |
| JWT errors after redeploy | Ensure `JWT_SECRET` is stable across restarts |

More DX detail: [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).

---

## Deploy & CI

### API (Render Blueprint)

[`render.yaml`](render.yaml) + [`backend/Dockerfile`](backend/Dockerfile):

1. Create a Render Blueprint (`morrow-api` Docker service).  
2. Set `DATABASE_URL` (Neon or other Postgres) and `OPENAI_API_KEY`.  
3. `JWT_SECRET` is generated by the Blueprint; `CORS_ORIGINS` defaults to `*`.  
4. Container CMD: `alembic upgrade head` then Uvicorn on `$PORT`.  
5. Health check: `/health`.

### Android APK (GitHub Actions)

[`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml)

| Detail | Value |
| --- | --- |
| Triggers | `workflow_dispatch`; pushes to `main` / `development` |
| Flow | Node 20 → JDK 17 → Android SDK → `npm ci` → `expo prebuild` → `assembleRelease` |
| Artifact | **`morrow-android-apk`** (`morrow-android.apk`) — JS bundle embedded (no Metro) |
| Signing | **Debug keystore** (Expo default) — public sideload release, **not** Play-signed |

Set repository variable `EXPO_PUBLIC_API_URL` to your HTTPS API (secret fallback accepted). If unset, CI embeds `https://api.example.invalid` so a missing URL fails loudly instead of shipping localhost.

```bash
gh workflow run android-apk.yml --ref development
gh run watch
```

`eas.json` defines optional EAS profiles; the documented CI path uses **Gradle**, not Expo cloud builds.

Full deploy notes: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## Testing, development & contributing

| Check | Command |
| --- | --- |
| Typecheck | `npm run typecheck` |
| Security tests | `npm run test:security` |
| Lint | `npx expo lint` |
| Doctor | `npx expo-doctor` |
| Manual Android QA | [`docs/DEVICE_PASS.md`](docs/DEVICE_PASS.md) |

Contribution workflow, product constraints (earn-only shop; no IAP), and PR expectations: [`CONTRIBUTING.md`](CONTRIBUTING.md).

---

## Roadmap

### Implemented (backend + mobile)

- FastAPI cutover from the previous Supabase runtime  
- Email auth: register / login / refresh / me / onboarding / account delete  
- Habits, goals, focus, planner subjects/tasks, shop, rewards ledger  
- Companion AI routes with rate limiting and safety redirects  
- Server-authoritative XP / coins / levels with idempotent awards  
- Android debug APK via GitHub Actions (`morrow-android-apk`)  
- Alembic initial schema + local Docker Postgres  
- Free / earn-only economy (no subscription product in repo)

### Partial

| Area | Status |
| --- | --- |
| Wellness check-ins & journal | Mobile UI + drafts; FastAPI / Alembic not mounted |
| World / compass | Mobile UI; no world router or tables yet |
| Achievements & soft challenges | Mobile UI; evaluation APIs pending |
| Study groups / shared tasks | Mobile UI; APIs pending |
| Companion memory CRUD beyond chat | Screens present; `/api/companion/*` not mounted |
| Seasonal events | Mobile UI; APIs pending |
| Password reset / email verify | Screens present; routes not mounted |
| Study-plan approve → create tasks | Draft AI route exists; approve path pending |
| Account data export | Client mapping only |
| Offline queue | Habits / goals / create_task only |

### Planned

- Public demo screenshots / store listing assets  
- Production signing / Play Store pipeline (debug APK path only today)  
- Port remaining archived schema surfaces onto FastAPI + Alembic as product priorities dictate  

---

## Credits & license

- Product & repository: [Hassan-jamshaid-dev/Morrow](https://github.com/Hassan-jamshaid-dev/Morrow)  
- Mobile foundation: Expo / React Native ecosystem  
- API: FastAPI, SQLAlchemy, Alembic  

**License:** This repository includes the MIT license text in [`LICENSE`](LICENSE). The file is the **Expo template notice** (Copyright 2015–present 650 Industries, Inc.). Treat Morrow-specific branding and assets according to project ownership when publishing.

---

## Docs index

| Doc | Topic |
| --- | --- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System boundaries, layering, flows |
| [`docs/DATABASE.md`](docs/DATABASE.md) | Models, tables, ER diagram |
| [`docs/API.md`](docs/API.md) | FastAPI route map + examples |
| [`docs/SECURITY.md`](docs/SECURITY.md) | Auth, secrets, privacy (from real code) |
| [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) | Local DX, scripts, conventions |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Render, Docker, APK CI, signing honesty |
| [`docs/GAME_LOOP.md`](docs/GAME_LOOP.md) | Progression + celebration pipeline |
| [`docs/UI_MOTION.md`](docs/UI_MOTION.md) | Motion tokens and reduced motion |
| [`docs/DEVICE_PASS.md`](docs/DEVICE_PASS.md) | Manual Android QA checklist |
| [`docs/archive/README.md`](docs/archive/README.md) | Legacy SQL archive (non-runtime) |
| [`AGENTS.md`](AGENTS.md) | Expo SDK conventions for coding agents |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to contribute |
