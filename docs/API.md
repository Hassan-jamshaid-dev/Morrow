# API

FastAPI application: **Morrow API** (`backend/app/main.py`), version `0.1.0`.

When the server is running locally:

| Resource | URL |
| --- | --- |
| Health | `GET /health` |
| Swagger UI | `/docs` |
| ReDoc | `/redoc` |
| OpenAPI schema | `/openapi.json` |

Authenticated business routes sit under `/api` and expect `Authorization: Bearer <access_token>` unless noted. Treat the live `/docs` UI as the source of truth for the running process.

## Mounted routers

### Auth — `/api/auth`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/register` | Email + password → token pair; seeds progress + owl |
| POST | `/login` | Email + password → token pair |
| POST | `/refresh` | Refresh token → token pair |
| GET | `/me` | Profile + progress + companion |
| POST | `/onboarding` | Complete onboarding fields |
| DELETE | `/account` | Delete user (cascade) |

Not mounted (client screens still exist): password forgot/reset, email verify resend.

### Habits — `/api/habits`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `` | List habits |
| POST | `` | Create |
| PATCH | `/{habit_id}` | Update |
| DELETE | `/{habit_id}` | Delete |
| POST | `/{habit_id}/complete` | Idempotent completion rewards |

Difficulty awards: easy **10 XP / 5 coins**, medium **20 / 10**, hard **35 / 15**.

### Goals — `/api/goals`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `` | List |
| POST | `` | Create |
| PATCH | `/{goal_id}` | Update |
| DELETE | `/{goal_id}` | Delete |
| POST | `/{goal_id}/complete` | Idempotent completion (**25 XP / 10 coins**) |

### Focus — `/api/focus`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/active` | Current session or null |
| POST | `/start` | Start session |
| POST | `/{session_id}/pause` | Pause |
| POST | `/{session_id}/resume` | Resume |
| POST | `/{session_id}/finish` | Finish + reward (under 60s → 0) |
| POST | `/{session_id}/cancel` | Cancel |

### Shop — `/api/shop`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/items` | Catalog |
| GET | `/inventory` | Owned items |
| POST | `/purchase` | Spend coins (earn-only; no IAP) |
| POST | `/equip` | Equip item on companion |
| POST | `/unequip/{slot}` | Clear slot |

Seed prices (coins): hat 100, scarf 150, glasses 200, outfit 300, room background 400, special environment 700.

### Planner

| Method | Path | Notes |
| --- | --- | --- |
| GET/POST | `/api/subjects` | Subject list / create |
| GET/POST | `/api/tasks` | Task list / create |
| PATCH | `/api/tasks/{task_id}` | Update (completion may award **15 XP / 5 coins**) |
| DELETE | `/api/tasks/{task_id}` | Delete |

### Rewards — `/api/rewards`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/award` | Privileged activity award with idempotency |

### AI — `/api/ai`

Requires `OPENAI_API_KEY` for live model responses. Per-user rate limit: 20/min. These routes award **0 XP / 0 coins**.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/companion-chat` | Owl chat + hard-coded safety redirects |
| POST | `/habit-suggestions` | Habit ideas (`requires_approval`) |
| POST | `/study-plan` | Draft study plan (`requires_approval`) |
| POST | `/reflection-prompt` | Gentle reflection prompt |

## Client adapters vs server

The Expo client (`src/lib/api/client.ts`) maps REST resources and legacy-style RPC names onto FastAPI paths. Some mapped paths are **not** implemented yet and will fail against the current server:

- Wellness check-ins / journal
- World / locations / placements
- Achievements, challenges, groups, seasonal events
- Companion memory CRUD beyond AI chat
- Account export
- Study-plan approve
- Password forgot/reset and email verify

Port those surfaces with new routers + Alembic revisions; do not resurrect `docs/archive/postgres-migrations/` as runtime schema.
