# Contributing

Thanks for helping with Morrow. Keep changes grounded in the existing Expo + FastAPI stack and in what the repository already ships.

## Before you start

1. Read the root [`README.md`](README.md) and [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md). Also skim [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/API.md`](docs/API.md), and [`docs/SECURITY.md`](docs/SECURITY.md) when touching those areas.
2. For Expo / React Native work, follow [`AGENTS.md`](AGENTS.md) (SDK 58 docs over training memory).
3. Do not commit secrets (`.env`, keys, credentials). Use the `.env.example` files.

## Workflow

1. Branch from `development` (or the repo’s active integration branch).
2. Prefer small, reviewable pull requests.
3. Match existing patterns: thin `app/` routes, domain code in `src/features/`, server authority for rewards.
4. Do not add subscription / IAP monetization — the product is free with an earn-only shop.
5. Schema changes belong in Alembic under `backend/alembic/versions/`, not in `docs/archive/`.
6. Do not invent features, badges, screenshots, or API routes in documentation. Document only what the code supports, and mark partial surfaces honestly.

## Checks to run locally

```bash
npm run typecheck
npm run test:security
```

For API changes, start Postgres + Uvicorn and verify `/docs` and `/health`.

## Pull requests

- Describe **why** the change exists.
- Note any new env vars (placeholders only).
- If the APK must hit a new API host, mention updating GitHub variable `EXPO_PUBLIC_API_URL`.
- Keep commit messages free of tool-attribution trailers; credit people, not editors.

## Code of conduct (lightweight)

Be respectful in issues and reviews. Do not file malicious or privacy-invasive requests against the companion or wellness surfaces.
