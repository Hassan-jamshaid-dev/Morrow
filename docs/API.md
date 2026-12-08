# API

FastAPI application: **Morrow API** (`backend/app/main.py`), version `0.1.0`.

When the server is running locally:

| Resource | URL |
| --- | --- |
| Health | `GET /health` → `{ "status": "ok" }` |
| Swagger UI | `/docs` |
| ReDoc | `/redoc` |
| OpenAPI schema | `/openapi.json` |

Authenticated business routes sit under `/api` and expect `Authorization: Bearer <access_token>` unless noted. Treat the live `/docs` UI as the source of truth for the running process.

## Mounted routers

Routers included in `create_app()`:

`auth`, `rewards`, `habits`, `focus`, `shop`, `goals`, `planner`, `ai`.

---

### Auth — `/api/auth`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/register` | Email + password → token pair; seeds progress + owl |
| POST | `/login` | Email + password → token pair |
| POST | `/refresh` | Refresh token → token pair |
| GET | `/me` | Profile + progress + companion |
| POST | `/onboarding` | Complete onboarding fields |
| DELETE | `/account` | Delete user (DB cascade) |

Not mounted (client screens still exist): password forgot/reset, email verify resend.

```bash
curl -s -X POST http://127.0.0.1:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","password":"choose-a-long-password"}'
```

Response shape: `{ "access_token", "refresh_token", "token_type": "bearer" }` (see `TokenPair` schema).

---

### Habits — `/api/habits`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `` | List habits |
| POST | `` | Create |
| PATCH | `/{habit_id}` | Update |
| DELETE | `/{habit_id}` | Delete |
| POST | `/{habit_id}/complete` | Idempotent completion rewards |

Difficulty awards: easy **10 XP / 5 coins**, medium **20 / 10**, hard **35 / 15**.

```bash
curl -s -X POST "http://127.0.0.1:8000/api/habits/$HABIT_ID/complete" \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{"completion_date":"2026-05-08","idempotency_key":"habit:'"$HABIT_ID"':2026-05-08"}'
```

---

### Goals — `/api/goals`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `` | List |
| POST | `` | Create |
| PATCH | `/{goal_id}` | Update |
| DELETE | `/{goal_id}` | Delete |
| POST | `/{goal_id}/complete` | Idempotent completion (**25 XP / 10 coins**) |

---

### Focus — `/api/focus`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/active` | Current session or null |
| POST | `/start` | Start session |
| POST | `/{session_id}/pause` | Pause |
| POST | `/{session_id}/resume` | Resume |
| POST | `/{session_id}/finish` | Finish + reward (under 60s → 0) |
| POST | `/{session_id}/cancel` | Cancel |

Focus XP/coins: `min(minutes, 120)` XP and `min(minutes // 2, 60)` coins from effective elapsed seconds.

---

### Shop — `/api/shop`

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/items` | Catalog (public read; no auth required in router) |
| GET | `/inventory` | Owned items (auth) |
| POST | `/purchase` | Spend coins (earn-only; no IAP) |
| POST | `/equip` | Equip item on companion |
| POST | `/unequip/{slot}` | Clear slot (`background` vs outfit) |

Seed prices (coins): hat 100, scarf 150, glasses 200, outfit 300, room background 400, special environment 700.

```bash
curl -s -X POST http://127.0.0.1:8000/api/shop/purchase \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{"item_id":"basic_hat"}'
```

---

### Planner

| Method | Path | Notes |
| --- | --- | --- |
| GET/POST | `/api/subjects` | Subject list / create |
| GET/POST | `/api/tasks` | Task list / create |
| PATCH | `/api/tasks/{task_id}` | Update (status → completed may award **15 XP / 5 coins**) |
| DELETE | `/api/tasks/{task_id}` | Delete |

---

### Rewards — `/api/rewards`

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/award` | Authenticated activity award with idempotency; body supplies `activity_type`, `xp`, `coins`, `idempotency_key` |

Prefer domain routers for product awards. See [SECURITY.md](SECURITY.md) for trust notes on this endpoint.

---

### AI — `/api/ai`

Requires `OPENAI_API_KEY` for live model responses (else 503). Per-user rate limit: **20 / minute**. These routes award **0 XP / 0 coins**.

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/companion-chat` | Owl chat + hard-coded safety redirects |
| POST | `/habit-suggestions` | Habit ideas (`requires_approval`) |
| POST | `/study-plan` | Draft study plan (`requires_approval`) |
| POST | `/reflection-prompt` | Gentle reflection prompt |

```bash
curl -s -X POST http://127.0.0.1:8000/api/ai/companion-chat \
  -H "Authorization: Bearer $ACCESS" \
  -H "Content-Type: application/json" \
  -d '{"message":"Help me plan a short study block"}'
```

---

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

Related: [ARCHITECTURE.md](ARCHITECTURE.md) · [DATABASE.md](DATABASE.md) · [SECURITY.md](SECURITY.md)
