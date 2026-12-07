# Morrow

**Soft progress for hard days.**

Morrow is an Android-first productivity companion for students and young adults: plan the work, keep the habits, earn XP and coins for real effort, and talk with an owl that never punishes rest. The mobile client is Expo; the source of truth for progression is a FastAPI + Postgres API. There are no subscriptions and no pay-to-win.

> Effort earns once on the server. Mood never pays out. Cosmetics cost coins you earned.

---

## Table of contents

1. [What is Morrow?](#what-is-morrow)
2. [Core features](#core-features)
3. [Screenshots](#screenshots)
4. [Tech stack](#tech-stack)
5. [Architecture](#architecture)
6. [Project structure](#project-structure)
7. [Getting started](#getting-started)
8. [Environment variables](#environment-variables)
9. [Database and Alembic](#database-and-alembic)
10. [Run backend and Expo](#run-backend-and-expo)
11. [API documentation](#api-documentation)
12. [Android APK](#android-apk)
13. [Deploying the API](#deploying-the-api)
14. [Contributing](#contributing)
15. [Roadmap](#roadmap)
16. [License](#license)

---

## What is Morrow?

Morrow combines a planner, habit loop, focus timer, and earn-only cosmetic shop around a single companion owl. Completing habits, goals, focus sessions, and tasks awards XP and coins through FastAPI with idempotency keys so retries cannot double-pay. Levels and balances live in Postgres (`player_progress`); the Expo app never mints currency locally.

The product stance is deliberate:

| Principle | Meaning in this repo |
| --- | --- |
| Free | No subscription product, IAP, or paid XP |
| Earn-only shop | Cosmetics cost coins from effort activities |
| Private wellness | Check-ins and journals are not reward surfaces |
| Soft companion | The owl does not suffer from inactivity |

An earlier stack used Supabase. The live path is FastAPI + Alembic. Historical SQL under `docs/archive/` is reference only.

---

## Core features

Features below are grounded in mounted FastAPI routers (`backend/app/routers/`) and the Expo screens that call them. Surfaces that still exist only as mobile UI against unmounted paths are called out under [Roadmap](#roadmap).

### Auth and onboarding

Email register, login, refresh, profile onboarding, and account delete (`/api/auth/*`). Registration seeds profile, `player_progress`, skills, and an owl companion. Password-reset and email-verify screens exist in the app; those API routes are not mounted yet.

### Planner

Subjects and tasks under `/api/subjects` and `/api/tasks`. Completing a task awards **15 XP / 5 coins** once via the server reward ledger.

### Habits

CRUD plus scheduled completion (`/api/habits`). Difficulty tiers award **10/5**, **20/10**, or **35/15** XP/coins with idempotent completion records.

### Goals

CRUD and period completion (`/api/goals`). Completing a goal awards **25 XP / 10 coins** once.

### Focus

Start, pause, resume, finish, and cancel (`/api/focus`). Finish rewards scale with elapsed time (sessions under 60 seconds pay nothing; XP and coins are capped). Session IDs can survive process death via local persistence; rewards still settle on the server.

### Progression

Server-owned level, total XP, and coins. Level curve: `needed = 100 + 25 × (level − 1)`, capped at 500 XP per level. The client animates from reward payloads (`src/features/progression/`) and never invents balances.

### Shop (earn-only)

Catalog, coin purchase, equip / unequip (`/api/shop`). Seed cosmetics include hats, scarf, glasses, outfit, and nest backgrounds (100–700 coins). No in-app purchases.

### Owl companion and AI

Vector/Reanimated owl on Home, Companion, Shop, and Profile. When `OPENAI_API_KEY` is set, FastAPI exposes:

| Route | Purpose |
| --- | --- |
| `POST /api/ai/companion-chat` | Owl chat (hard safety replies; **0 XP/coins**) |
| `POST /api/ai/habit-suggestions` | Draft habits (`requires_approval`) |
| `POST /api/ai/study-plan` | Draft study plan (`requires_approval`) |
| `POST /api/ai/reflection-prompt` | Gentle journal prompt |

Rate limit: 20 requests/minute/user. Provider keys never ship in the Expo bundle.

### Wellness (partial)

Tab and screens for check-ins, journal, history, and a local breathe exercise. Breathe is fully on-device. Check-in/journal persistence APIs are **not** mounted on FastAPI yet; drafts can sit in AsyncStorage. Mood never grants XP or coins by design.

### Worlds, achievements, groups, events (UI ahead of API)

Compass / world map, achievements, soft challenges, study groups, and seasonal events have Expo routes and client adapters. Corresponding FastAPI routers and Alembic tables are not in the current schema — treat them as planned, not live.

### Offline

NetInfo-backed queue can replay `complete_habit`, `complete_goal`, and `create_task` with idempotency keys. Task and journal drafts persist locally. Local storage is never the source of truth for coins or XP.

---

## Screenshots

Product screenshots are not in the repository yet. Shipping visual assets today:

| Asset | Path |
| --- | --- |
| App icon | `assets/icon.png` |
| Splash | `assets/splash-icon.png` |
| Adaptive icons | `assets/android-icon-*.png` |
| Web favicon | `assets/favicon.png` |

Store-ready captures and a short demo reel are tracked as follow-up work (see [Roadmap](#roadmap)).

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Mobile | Expo SDK ~58, React Native, TypeScript, Expo Router (`app/`) |
| Styling | NativeWind 4, tokens in `src/theme/` |
| Client data | TanStack Query, Zustand, AsyncStorage / SecureStore |
| Backend | FastAPI (`Morrow API` v0.1.0), Uvicorn |
| Database | Postgres 16 (Docker Compose locally; Neon common in hosting) |
| Migrations | Alembic (`backend/alembic/`) |
| AI | OpenAI HTTP API from FastAPI only (`/api/ai/*`) |
| Packages | npm (`package-lock.json`); Python deps in `backend/requirements.txt` |
| CI APK | GitHub Actions → artifact `morrow-android-apk` |

Android package: `com.morrow.app`. Deep link scheme: `morrow://`.

---

## Architecture

```mermaid
flowchart LR
  subgraph client [Expo / React Native]
    App[app/ routes + src/features]
  end
  subgraph api [FastAPI]
    Routers["/api/* + /health"]
  end
  subgraph data [Postgres]
    DB[(player_progress, ledgers, catalog)]
  end
  subgraph ai [OpenAI]
    Models[Optional /api/ai]
  end
  App -->|"EXPO_PUBLIC_API_URL\nJWT access/refresh"| Routers
  Routers -->|SQLAlchemy async / asyncpg| DB
  Routers -->|server-side only| Models
```

- The app talks only to FastAPI. `DATABASE_URL`, `JWT_SECRET`, and `OPENAI_API_KEY` stay on the server.
- Rewards run in DB transactions with idempotency keys.
- Interactive OpenAPI UI is at `/docs` when the API is running.

Deeper notes: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Project structure

```
Morrow/
├── app/                      # Expo Router screens (routes only)
│   ├── (auth)/               # Sign-in, sign-up, verify, password reset
│   ├── (onboarding)/         # First-run preferences
│   ├── (tabs)/               # Home, Planner, Wellness, Companion, Profile
│   ├── shop/ focus/ goals/ habits/ world/ …
│   └── _layout.tsx
├── src/
│   ├── components/           # Shared UI
│   ├── features/             # Domain modules (auth, habits, shop, …)
│   ├── lib/                  # API client, analytics scrubber, storage
│   ├── providers/            # Query, auth, sync, progression host
│   └── theme/                # Colours, fonts, motion
├── backend/
│   ├── app/                  # FastAPI app, routers, models, services
│   ├── alembic/              # Schema migrations (001_initial_schema)
│   ├── Dockerfile            # Render / container image
│   ├── requirements.txt
│   └── .env.example
├── docs/                     # Architecture, API, development, game loop
│   └── archive/              # Historical SQL (non-runtime)
├── tests/                    # Bundle secrets, analytics, reward contracts
├── assets/                   # Icons + splash
├── .github/workflows/        # android-apk.yml
├── docker-compose.yml        # Local Postgres 16
├── render.yaml               # Render Blueprint for the API
├── eas.json                  # Optional EAS profiles (CI uses Gradle)
├── AGENTS.md                 # Expo SDK conventions for coding agents
└── package.json
```

---

## Getting started

### Prerequisites

- Node.js **20+** and npm
- Python **3.11+** (backend image uses 3.12-class tooling)
- Docker (local Postgres via `docker-compose.yml`)
- Android emulator or device for the mobile app
- JDK **17** if you build the APK locally with Gradle

### 1. Clone and install

```bash
git clone https://github.com/Hassan-jamshaid-dev/Morrow.git
cd Morrow
npm install
# If peer dependency conflicts appear:
npm install --legacy-peer-deps
```

### 2. Configure environment

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

Set `EXPO_PUBLIC_API_URL` in the root `.env` to a URL the device can reach. Keep backend secrets in `backend/.env` only — never in the Expo public env.

### 3. Database + API

```bash
docker compose up -d db
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Start Expo

```bash
npm start
# or
npm run android
```

After adding native modules, prefer a development build (`npx expo run:android`) over Expo Go alone. See [`AGENTS.md`](AGENTS.md).

---

## Environment variables

Examples only — never commit real secrets.

### Mobile (root `.env`)

| Variable | Example | Notes |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | `http://10.0.2.2:8000` | Embedded at build / bundler time. Android emulator often uses `10.0.2.2`; a physical device needs your LAN IP or an HTTPS API URL. |

Do **not** put `DATABASE_URL`, `JWT_SECRET`, or `OPENAI_API_KEY` in the app env.

### Backend (`backend/.env`)

| Variable | Example | Notes |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql+asyncpg://morrow:morrow@127.0.0.1:5432/morrow` | Async SQLAlchemy URL; Neon `postgresql://` is rewritten to `+asyncpg` |
| `JWT_SECRET` | `change-me-to-a-long-random-string` | Required in production |
| `JWT_ALGORITHM` | `HS256` | Optional; default HS256 |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Optional |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `30` | Optional |
| `OPENAI_API_KEY` | _(empty)_ | Required for live `/api/ai/*` responses |
| `OPENAI_MODEL` | `gpt-4.1-mini` | Optional |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Optional |
| `CORS_ORIGINS` | `*` | Comma-separated origins, or `*` |

Templates: [`.env.example`](.env.example), [`backend/.env.example`](backend/.env.example).

---

## Database and Alembic

Local Postgres:

```bash
docker compose up -d db
```

Compose credentials match the backend example (`morrow` / `morrow` / db `morrow` on port `5432`).

Apply schema from `backend/`:

```bash
cd backend
alembic upgrade head
```

Runtime schema is owned by Alembic (`backend/alembic/versions/001_initial_schema.py`). Historical Supabase-era SQL under `docs/archive/postgres-migrations/` is **not** applied by the app — see [`docs/archive/README.md`](docs/archive/README.md).

On API boot, FastAPI seeds the shop catalog if those rows are missing.

---

## Run backend and Expo

| Process | Command |
| --- | --- |
| Postgres | `docker compose up -d db` |
| API | `cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000` |
| Expo | `npm start` / `npm run android` |
| Typecheck | `npm run typecheck` |
| Security tests | `npm run test:security` |
| Lint | `npx expo lint` |

Health check: `GET /health` → `{ "status": "ok" }`.

| Target | Typical `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Android emulator → host API | `http://10.0.2.2:8000` |
| Physical device on LAN | `http://<host-lan-ip>:8000` |
| Deployed API | `https://<your-api-host>` |

---

## API documentation

With the backend running:

| Resource | URL |
| --- | --- |
| Swagger UI | `http://127.0.0.1:8000/docs` |
| OpenAPI JSON | `http://127.0.0.1:8000/openapi.json` |
| ReDoc | `http://127.0.0.1:8000/redoc` |
| Health | `http://127.0.0.1:8000/health` |

Mounted today: `/api/auth`, `/api/rewards`, `/api/habits`, `/api/focus`, `/api/shop`, `/api/goals`, `/api/subjects`, `/api/tasks`, `/api/ai`, plus `/health`.

Route map: [`docs/API.md`](docs/API.md). Treat the live `/docs` UI as the source of truth for the running server.

---

## Android APK

**Preferred path:** GitHub Actions [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml).

| Detail | Value |
| --- | --- |
| Triggers | `workflow_dispatch`; pushes to `main` / `development` |
| Flow | Node 20 → JDK 17 → Android SDK → `npm ci` → `npx expo prebuild --platform android` → Gradle `assembleDebug` |
| Artifact | **`morrow-android-apk`** (`morrow-android.apk`) |
| Signing | Ephemeral debug keystore — sideload / QA only, not Play Store |

> **Important:** set repository variable `EXPO_PUBLIC_API_URL` to your deployed HTTPS API (for example a Render service URL). CI also accepts a secret with the same name. If unset, CI embeds `https://api.example.invalid` so a missing URL fails loudly instead of shipping localhost.

```bash
gh workflow run android-apk.yml --ref development
gh run watch
```

Download: GitHub → Actions → **Android APK** → artifact **morrow-android-apk**.

### Local Gradle

`android/` is generated (Continuous Native Generation) and typically gitignored:

```bash
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleDebug    # Windows
# ./gradlew assembleDebug      # macOS/Linux
```

`eas.json` defines optional EAS profiles; the documented CI path uses Gradle, not Expo cloud builds.

---

## Deploying the API

[`render.yaml`](render.yaml) + [`backend/Dockerfile`](backend/Dockerfile):

1. Create a Render Blueprint from this repository (`morrow-api` Docker service).
2. Set `DATABASE_URL` (Neon or other Postgres) and `OPENAI_API_KEY` in Render.
3. `JWT_SECRET` is generated by the Blueprint; `CORS_ORIGINS` defaults to `*`.
4. Container CMD runs `alembic upgrade head` then Uvicorn on `$PORT`.
5. Health check path: `/health`.

After the service is healthy, point GitHub `EXPO_PUBLIC_API_URL` at that HTTPS origin and rebuild the APK.

---

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for branch workflow, checks, and product constraints (earn-only shop; no IAP). Local DX detail lives in [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md).

### Docs index

| Doc | Topic |
| --- | --- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System boundaries and design choices |
| [`docs/API.md`](docs/API.md) | FastAPI route map |
| [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) | Local DX, scripts, CI |
| [`docs/GAME_LOOP.md`](docs/GAME_LOOP.md) | Progression + celebration pipeline |
| [`docs/UI_MOTION.md`](docs/UI_MOTION.md) | Motion tokens and reduced motion |
| [`docs/DEVICE_PASS.md`](docs/DEVICE_PASS.md) | Manual Android QA checklist |
| [`docs/archive/README.md`](docs/archive/README.md) | Legacy SQL archive (non-runtime) |
| [`AGENTS.md`](AGENTS.md) | Agent / Expo SDK conventions |

---

## Roadmap

### Done (backend + mobile)

- FastAPI cutover from the previous Supabase runtime
- Email auth (register / login / refresh / me / onboarding / account delete)
- Habits, goals, focus, planner subjects/tasks, shop, rewards ledger
- Companion AI routes with rate limiting and safety redirects
- Server-authoritative XP / coins / levels with idempotent awards
- Android debug APK via GitHub Actions (`morrow-android-apk`)
- Alembic initial schema + local Docker Postgres
- Free / earn-only economy (no subscription product)

### Planned / partial

| Area | Status |
| --- | --- |
| Wellness check-ins & journal APIs | Mobile UI + drafts; FastAPI / Alembic not mounted |
| World / compass unlock & travel | Mobile UI; no world router or tables yet |
| Achievements & soft challenges | Mobile UI; evaluation APIs pending |
| Study groups / shared tasks | Mobile UI; APIs pending |
| Companion memory CRUD beyond chat | Screens present; `/api/companion/*` not mounted |
| Seasonal events | Mobile UI; APIs pending |
| Password reset / email verify APIs | Screens present; routes not mounted |
| Study-plan approve → create tasks | Draft AI route exists; approve RPC pending |
| Account data export | Client mapping only |
| Public demo screenshots / store assets | Icons and splash only today |
| Production signing / Play Store pipeline | Debug APK path only |

---

## License

This repository includes the MIT license text in [`LICENSE`](LICENSE). The file is the Expo template notice (Copyright 2015–present 650 Industries, Inc.). Treat Morrow-specific branding and assets according to project ownership when publishing.
