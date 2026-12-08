# Development

Local developer experience for the Expo client and FastAPI backend.

## Prerequisites

- Node.js **20+**
- npm (lockfile: `package-lock.json`)
- Python **3.11+** (container uses **3.12**)
- Docker (local Postgres)
- Android SDK / emulator for device runs; JDK **17** for local Gradle

## First-time setup

```bash
npm install
# npm install --legacy-peer-deps   # if peer conflicts appear

cp .env.example .env
cp backend/.env.example backend/.env

docker compose up -d db

cd backend
python -m venv .venv
```

Activate the venv, then:

```bash
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Windows PowerShell activation: `.\.venv\Scripts\activate`  
macOS/Linux: `source .venv/bin/activate`

### `EXPO_PUBLIC_API_URL`

| Target | Typical URL |
| --- | --- |
| Android emulator → host API | `http://10.0.2.2:8000` |
| Physical device on LAN | `http://<host-lan-ip>:8000` |
| Deployed API | `https://<your-api-host>` |

Backend secrets belong only in `backend/.env`.

## Day-to-day commands

| Task | Command |
| --- | --- |
| Start Postgres | `docker compose up -d db` |
| Start API | `cd backend && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000` |
| Start Expo | `npm start` / `npm run android` |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) |
| Security tests | `npm run test:security` |
| Lint (Expo) | `npx expo lint` |
| Doctor | `npx expo-doctor` |
| Align deps | `npx expo install --fix` |
| JS bundle sanity | `npx expo export --platform android` |

Prefer `npx expo install <package>` over raw npm for native modules (see [`AGENTS.md`](../AGENTS.md)). Expo SDK major is **58** in this repo.

## Backend notes

- Config: `backend/app/core/config.py` (reads `backend/.env` and optionally root `.env`).
- Entry: `backend/app/main.py` → `uvicorn app.main:app`.
- Migrations: `alembic revision` / `alembic upgrade head` from `backend/`.
- Current head: `backend/alembic/versions/001_initial_schema.py`.
- Container: `backend/Dockerfile` runs migrations then Uvicorn on `$PORT` (default 8000).
- Local DB: `docker-compose.yml` service `db` (Postgres 16, user/password/db `morrow`).
- Shop seed: on API lifespan, missing catalog rows are inserted from `SHOP_SEED` in `main.py`.
- Python deps: `backend/requirements.txt` (FastAPI 0.115.x, SQLAlchemy 2.0.x, Alembic, asyncpg, jose, passlib/bcrypt, httpx).

## Frontend notes

- Routes only in `app/`; domain logic in `src/features/`.
- HTTP + session: `src/lib/api/client.ts`.
- Progression celebrations: `src/features/progression/`.
- Offline queue: `src/features/offline/mutationQueue.ts` + `NetSync`.
- Motion / reduced motion: `src/theme/motion.ts`, `motionPreference.ts`.

## CI

Workflow `.github/workflows/android-apk.yml` builds a debug APK and uploads artifact `morrow-android-apk`. Details: [DEPLOYMENT.md](DEPLOYMENT.md).

## Secrets hygiene

- `.env` files are gitignored; `/dist-apk/` and `*.apk` are ignored.
- `tests/bundle-secrets.test.mjs` fails if service-role / OpenAI-style secrets appear in app sources.
- Never commit real Neon / JWT / OpenAI credentials.

## Conventions

1. Keep routes thin in `app/`; put domain logic in `src/features/`.
2. Never invent XP/coins on the client — parse server reward payloads.
3. Schema changes belong in Alembic under `backend/alembic/versions/`, not in `docs/archive/`.
4. Do not add subscription / IAP monetization — the product is free with an earn-only shop.
5. Before calling work done: `npm run typecheck` and `npm run test:security`.
6. Document only what the code supports; mark partial surfaces honestly.

## Common errors

| Symptom | Likely fix |
| --- | --- |
| Emulator cannot hit API | `EXPO_PUBLIC_API_URL=http://10.0.2.2:8000` |
| Device cannot hit API | Use LAN IP; open firewall for `:8000` |
| `relation does not exist` | `alembic upgrade head` |
| AI 503 | Set `OPENAI_API_KEY` |
| Peer dependency conflicts | `npm install --legacy-peer-deps` |

## Manual QA

Use [`DEVICE_PASS.md`](DEVICE_PASS.md) on a physical Android device after release candidates.

Related: [ARCHITECTURE.md](ARCHITECTURE.md) · [DEPLOYMENT.md](DEPLOYMENT.md) · [CONTRIBUTING.md](../CONTRIBUTING.md)
