# Morrow

**Soft progress for school days — goals, habits, focus, and a companion owl that never punishes rest.**

Morrow is an Android-first Expo app backed by FastAPI and Postgres. Effort earns XP and coins on the server once; wellness stays private and never pays out; the shop spends earned coins on cosmetics only. There are no subscriptions and no pay-to-win.

> A little better every day — never punished for the days you need rest.

---

## Table of contents

1. [What is Morrow?](#what-is-morrow)
2. [Core features](#core-features)
3. [Tech stack](#tech-stack)
4. [Architecture](#architecture)
5. [Project structure](#project-structure)
6. [Getting started](#getting-started)
7. [Environment variables](#environment-variables)
8. [Database setup](#database-setup)
9. [Running the app](#running-the-app)
10. [API docs](#api-docs)
11. [Development workflow](#development-workflow)
12. [Building an APK](#building-an-apk)
13. [Deploying the API](#deploying-the-api)
14. [Roadmap](#roadmap)
15. [Docs index](#docs-index)
16. [Acknowledgements](#acknowledgements)
17. [License](#license)

---

## What is Morrow?

Morrow helps students and young adults keep structure without streak guilt. You plan tasks, keep habits, run focus sessions, and talk with an owl companion. Progression (level, XP, coins, inventory) is **server-authoritative** over FastAPI + Postgres. The mobile client uses Expo Router, TanStack Query, and Zustand for offline drafts — it never mints currency locally.

**Product stance**

- Free forever: no subscriptions, IAP paywalls, or paid XP
- Earn-only shop: cosmetics cost coins from habits, goals, focus, and tasks
- No mood rewards: check-ins and journals do not grant XP or coins
- Owl does not suffer from inactivity

---

## Core features

Implemented end-to-end against the current FastAPI backend (`backend/app/routers/`):

| Area | What works |
| --- | --- |
| **Auth & onboarding** | Email register / login / refresh, profile onboarding, account delete |
| **Planner** | Subjects and tasks; completing a task awards XP/coins once |
| **Habits** | CRUD + daily completion with idempotent rewards |
| **Goals** | CRUD + completion with idempotent rewards |
| **Focus** | Start / pause / resume / finish / cancel sessions; finish awards based on elapsed time |
| **Shop** | Catalog, purchase with coins, equip / unequip on the companion |
| **Progress** | Level, total XP, coins via `player_progress` and reward ledger |
| **Companion AI** | Chat, habit suggestions, study-plan draft, reflection prompt (OpenAI when `OPENAI_API_KEY` is set) |

Mobile screens also exist for wellness, world/compass, achievements, challenges, groups, seasonal events, companion memories, and study-plan approval. Those flows call API paths that are **not yet** mounted on FastAPI — see [Roadmap](#roadmap).

Screenshots / demo recordings: **TBD** (repo currently ships app icons and splash under `assets/` only).

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Mobile | Expo SDK ~58, React Native, TypeScript, Expo Router (`app/`) |
| Styling | NativeWind 4 + tokens in `src/theme/` |
| Client data | TanStack Query, Zustand, AsyncStorage / SecureStore |
| API | FastAPI (`Morrow API` v0.1.0), Uvicorn |
| Database | Postgres 16 (local Docker Compose or hosted Neon) |
| Migrations | Alembic (`backend/alembic/`) |
| AI | OpenAI HTTP API from FastAPI (`/api/ai/*`) |
| Package manager | npm (`package-lock.json`) |
| CI APK | GitHub Actions → artifact `morrow-android-apk` |

Android package: `com.morrow.app`. Deep link scheme: `morrow://`.

---

## Architecture

```
┌─────────────────────┐     EXPO_PUBLIC_API_URL      ┌──────────────────────┐
│  Expo / RN client   │ ───────────────────────────► │  FastAPI (Uvicorn)   │
│  app/ + src/        │ ◄──── JWT access/refresh ────│  /api/* + /health    │
└─────────────────────┘                              └──────────┬───────────┘
                                                                │
                                                     SQLAlchemy async
                                                                │
                                                     ┌──────────▼───────────┐
                                                     │  Postgres (Neon/local)│
                                                     └──────────────────────┘
                                                                │
                                                     OpenAI (optional, AI routes)
```

- The app talks only to FastAPI over `EXPO_PUBLIC_API_URL`. Database credentials and `OPENAI_API_KEY` stay on the server.
- Rewards use idempotency keys so offline retries cannot double-pay.
- Interactive OpenAPI UI is served by FastAPI at `/docs` when the API is running.

More detail: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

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
│   ├── alembic/              # Schema migrations
│   ├── Dockerfile            # Render / container image
│   └── .env.example
├── docs/                     # Architecture, API, development, game loop
│   └── archive/              # Historical SQL (non-runtime)
├── tests/                    # Bundle secrets, analytics, reward contracts
├── assets/                   # Icons + splash
├── .github/workflows/        # android-apk.yml
├── docker-compose.yml        # Local Postgres 16
├── render.yaml               # Render Blueprint for the API
├── eas.json                  # Optional EAS profiles (CI uses Gradle)
├── AGENTS.md                 # Conventions for coding agents
└── package.json
```

---

## Getting started

### Prerequisites

- Node.js **20+** and npm
- Python **3.11+** (backend tested with 3.12 in Docker)
- Docker (for local Postgres via `docker-compose.yml`)
- Android emulator or device for the mobile app

### 1. Clone and install the app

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

Set `EXPO_PUBLIC_API_URL` in the root `.env` to a URL the device can reach. Set backend secrets only in `backend/.env` — never in the Expo bundle.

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

After adding native modules, prefer a development build (`npx expo run:android`) over Expo Go alone.

---

## Environment variables

### Mobile (root `.env`)

| Variable | Example | Notes |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | `http://10.0.2.2:8000` | Embedded at build time. Emulator often uses `10.0.2.2`; a physical device needs your LAN or HTTPS API URL. |

Do **not** put `DATABASE_URL`, `JWT_SECRET`, or `OPENAI_API_KEY` in the app env.

### Backend (`backend/.env`)

| Variable | Example | Notes |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql+asyncpg://morrow:morrow@127.0.0.1:5432/morrow` | Async SQLAlchemy URL (Neon `postgresql://` is rewritten to `+asyncpg`) |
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

## Database setup

Local Postgres:

```bash
docker compose up -d db
```

Compose service credentials match the backend example URL (`morrow` / `morrow` / db `morrow` on port `5432`).

Apply schema:

```bash
cd backend
alembic upgrade head
```

Runtime schema is owned by Alembic (`backend/alembic/versions/`). Historical Supabase-era SQL under `docs/archive/postgres-migrations/` is **not** applied by the app — see [`docs/archive/README.md`](docs/archive/README.md).

On API boot, FastAPI seeds a small shop catalog if those rows are missing.

---

## Running the app

| Process | Command |
| --- | --- |
| Postgres | `docker compose up -d db` |
| API | `cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000` |
| Expo | `npm start` / `npm run android` |
| Typecheck | `npm run typecheck` |
| Security tests | `npm run test:security` |

Health check: `GET /health` → `{ "status": "ok" }`.

---

## API docs

With the backend running:

- Swagger UI: `http://127.0.0.1:8000/docs`
- OpenAPI JSON: `http://127.0.0.1:8000/openapi.json`
- ReDoc: `http://127.0.0.1:8000/redoc`

Route summary: [`docs/API.md`](docs/API.md).

Mounted routers today: `/api/auth`, `/api/rewards`, `/api/habits`, `/api/focus`, `/api/shop`, `/api/goals`, `/api/subjects`, `/api/tasks`, `/api/ai`, plus `/health`.

---

## Development workflow

1. Prefer `npx expo install <package>` for Expo-aligned versions (see `AGENTS.md`).
2. Keep routes thin in `app/`; put domain logic in `src/features/`.
3. Never invent XP/coins on the client — parse server reward payloads.
4. Before calling work done: `npm run typecheck` and `npm run test:security`.
5. Schema changes: new Alembic revision under `backend/alembic/versions/`, then `alembic upgrade head`.

Full notes: [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md).

---

## Building an APK

**Preferred path:** GitHub Actions workflow [`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml).

- Triggers: `workflow_dispatch`, pushes to `main` / `development`
- Flow: Node 20 → JDK 17 → Android SDK → `npm ci` → `npx expo prebuild --platform android` → Gradle `assembleDebug`
- Uploads artifact **`morrow-android-apk`** (`morrow-android.apk`)
- Ephemeral debug keystore — **sideload / QA only**, not Play Store signing

Set repository variable `EXPO_PUBLIC_API_URL` to your deployed HTTPS API (for example the Render service URL). CI also accepts a secret with the same name as fallback. If unset, CI embeds `https://api.example.invalid` so a missing URL fails loudly instead of shipping localhost.

```bash
gh workflow run android-apk.yml --ref development
gh run watch
```

Download: GitHub → Actions → **Android APK** → artifact **morrow-android-apk**.

### Local Gradle

`android/` is gitignored (Continuous Native Generation):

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

## Roadmap

### Done (backend + mobile)

- FastAPI cutover from the previous Supabase runtime
- Auth, habits, goals, focus, planner tasks/subjects, shop, rewards ledger
- Companion AI routes with rate limiting and safety redirects
- Android debug APK via GitHub Actions
- Alembic initial schema + local Docker Postgres
- Free / earn-only economy (no subscription product)

### Planned / partial (mobile UI present; FastAPI routes or Alembic tables still incomplete)

- Wellness check-ins & journal persistence APIs
- World / location unlock catalog and travel endpoints
- Achievements & soft challenges evaluation APIs
- Study groups and shared task metadata APIs
- Companion memory CRUD beyond chat
- Seasonal events
- Account data export endpoint
- Study-plan **approve → create tasks** RPC
- Public demo screenshots / store listing assets
- Production signing / Play Store release pipeline

---

## Docs index

| Doc | Topic |
| --- | --- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System boundaries and design choices |
| [`docs/API.md`](docs/API.md) | FastAPI route map |
| [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) | Local DX, scripts, CI |
| [`docs/GAME_LOOP.md`](docs/GAME_LOOP.md) | Progression + celebration pipeline |
| [`docs/UI_MOTION.md`](docs/UI_MOTION.md) | Motion tokens and reduced motion |
| [`docs/DEVICE_PASS.md`](docs/DEVICE_PASS.md) | Manual Android QA checklist |
| [`docs/archive/README.md`](docs/archive/README.md) | Legacy SQL archive (non-runtime) |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to contribute |
| [`AGENTS.md`](AGENTS.md) | Agent / Expo SDK conventions |

---

## Acknowledgements

- Built with [Expo](https://expo.dev/), [React Native](https://reactnative.dev/), and [FastAPI](https://fastapi.tiangolo.com/).
- Local database via [Postgres](https://www.postgresql.org/) / [Docker Compose](https://docs.docker.com/compose/); hosted deployments commonly use [Neon](https://neon.tech/).
- Optional companion generation via the OpenAI API.

---

## License

This repository includes an MIT license text in [`LICENSE`](LICENSE). The file is the Expo template notice (Copyright 2015–present 650 Industries, Inc.). Treat Morrow-specific branding and assets according to project ownership when publishing.
