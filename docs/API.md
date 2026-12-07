# API

FastAPI application: **Morrow API** (`backend/app/main.py`).

When the server is running locally:

| Resource | URL |
| --- | --- |
| Health | `GET /health` |
| Swagger UI | `/docs` |
| ReDoc | `/redoc` |
| OpenAPI schema | `/openapi.json` |

All authenticated business routes sit under `/api` and expect `Authorization: Bearer <access_token>` unless noted.

## Mounted routers

### Auth — `/api/auth`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/register` | Email + password → token pair |
| POST | `/login` | Email + password → token pair |
| POST | `/refresh` | Refresh token → token pair |
| GET | `/me` | Profile + progress + companion |
| POST | `/onboarding` | Complete onboarding fields |
| DELETE | `/account` | Delete user (cascade) |

### Habits — `/api/habits`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `` | List habits |
| POST | `` | Create |
| PATCH | `/{habit_id}` | Update |
| DELETE | `/{habit_id}` | Delete |
| POST | `/{habit_id}/complete` | Idempotent completion rewards |

### Goals — `/api/goals`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `` | List |
| POST | `` | Create |
| PATCH | `/{goal_id}` | Update |
| DELETE | `/{goal_id}` | Delete |
| POST | `/{goal_id}/complete` | Idempotent completion rewards |

### Focus — `/api/focus`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/active` | Current session or null |
| POST | `/start` | Start session |
| POST | `/{session_id}/pause` | Pause |
| POST | `/{session_id}/resume` | Resume |
| POST | `/{session_id}/finish` | Finish + reward |
| POST | `/{session_id}/cancel` | Cancel |

### Shop — `/api/shop`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/items` | Catalog |
| GET | `/inventory` | Owned items |
| POST | `/purchase` | Spend coins |
| POST | `/equip` | Equip item on companion |
| POST | `/unequip/{slot}` | Clear slot |

### Planner

| Method | Path | Notes |
| --- | --- | --- |
| GET/POST | `/api/subjects` | Subject list / create |
| GET/POST | `/api/tasks` | Task list / create |
| PATCH | `/api/tasks/{task_id}` | Update (completion may award XP/coins) |
| DELETE | `/api/tasks/{task_id}` | Delete |

### Rewards — `/api/rewards`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/award` | Privileged activity award with idempotency |

### AI — `/api/ai`

Requires `OPENAI_API_KEY` for live model responses. Per-user rate limit applies.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/companion-chat` | Owl chat |
| POST | `/habit-suggestions` | Habit ideas |
| POST | `/study-plan` | Draft study plan |
| POST | `/reflection-prompt` | Gentle reflection prompt |

## Client adapters

The Expo client (`src/lib/api/client.ts`) maps both REST resources and legacy-style RPC names onto these paths. Some mapped paths (world, wellness, groups, achievements, seasonal, companion memories, account export, study-plan approve) are **not** implemented in FastAPI yet — calls will fail until those routers land. Treat OpenAPI `/docs` as the source of truth for what the running server exposes.
