# Database

Runtime schema is owned by **Alembic**. Do not apply archived Supabase-era SQL against a FastAPI database.

| Item | Path |
| --- | --- |
| Models | `backend/app/models/entities.py` |
| Initial migration | `backend/alembic/versions/001_initial_schema.py` |
| Local Compose | `docker-compose.yml` (Postgres 16, db/user/password `morrow`) |
| Archive (non-runtime) | `docs/archive/postgres-migrations/` |

```bash
cd backend
alembic upgrade head
```

On API lifespan, missing shop catalog rows are inserted from `SHOP_SEED` in `backend/app/main.py`.

## Entity relationship (live tables)

```mermaid
erDiagram
  users ||--o| profiles : has
  users ||--o| player_progress : has
  users ||--o| companion_profiles : has
  users ||--o{ skills : has
  users ||--o{ subjects : owns
  users ||--o{ tasks : owns
  users ||--o{ habits : owns
  users ||--o{ goals : owns
  users ||--o{ focus_sessions : owns
  users ||--o{ transactions : ledger
  users ||--o{ inventory : owns
  subjects ||--o{ tasks : groups
  tasks ||--o{ task_subtasks : contains
  habits ||--o{ habit_completions : logs
  goals ||--o{ goal_completions : logs
  shop_items ||--o{ inventory : catalog

  users {
    uuid id PK
    string email UK
    text password_hash
  }
  profiles {
    uuid id PK_FK
    bool onboarding_completed
    text display_name
  }
  player_progress {
    uuid user_id PK_FK
    int level
    int total_xp
    int coins
  }
  companion_profiles {
    uuid user_id PK_FK
    text companion_id
    text evolution_stage
    text equipped_outfit_id
    text equipped_background_id
  }
  transactions {
    uuid id PK
    text activity_type
    int xp_delta
    int coin_delta
    text idempotency_key UK
  }
  shop_items {
    text id PK
    int price_coins
    text equip_slot
  }
```

## Table reference

### Identity & profile

| Table | Purpose |
| --- | --- |
| `users` | Email + bcrypt `password_hash` |
| `profiles` | Display name, onboarding flags, academic/wellbeing goal arrays, notification JSON |
| `companion_profiles` | Owl companion defaults (`companion_id=owl`, `evolution_stage=hatchling`), equip slots |
| `player_progress` | `level`, `total_xp`, `coins` (check constraints ≥ 0 / level ≥ 1) |
| `skills` | Composite PK `(user_id, skill_type)`; types seeded: `knowledge`, `focus`, `balance`, `personal_growth` |

### Planner

| Table | Purpose |
| --- | --- |
| `subjects` | Named subject with color; soft `archived` |
| `tasks` | Title, notes, due, priority, status, optional `subject_id` |
| `task_subtasks` | Ordered checklist rows under a task |

### Habits & goals

| Table | Purpose |
| --- | --- |
| `habits` | Frequency, `schedule_days`, difficulty, reminder, pause/archive |
| `habit_completions` | Unique `(habit_id, completion_date)` + unique `idempotency_key`; stores awarded XP/coins |
| `goals` | Cadence, `target_count`, reminders |
| `goal_completions` | Unique `(goal_id, period_key)` + unique `idempotency_key` |

### Focus & economy

| Table | Purpose |
| --- | --- |
| `focus_sessions` | Planned seconds, pause accounting, optional unique `idempotency_key`, awarded XP/coins |
| `transactions` | Append-only reward/purchase ledger; unique `idempotency_key`; JSON `metadata` |
| `shop_items` | Catalog (string ids); price in coins |
| `inventory` | Composite PK `(user_id, item_id)` |

## Integrity highlights

- `ON DELETE CASCADE` from `users` for owned rows (account delete uses bulk `DELETE` on `users`).
- Habit/goal completion uniqueness prevents double-complete for the same day/period.
- Transaction idempotency uniqueness is the global double-pay guard used by `award_activity_reward`.
- Shop purchase uses key pattern `shop_purchase:{user_id}:{item_id}`.

## Not in current Alembic revision

These appear in mobile client adapters and/or archived SQL, but **not** in `001_initial_schema.py`:

- `wellbeing_entries`, `journal_entries`
- `worlds`, `locations`, unlock / placement tables
- `achievements`, `user_achievements`
- challenges, groups, seasonal event tables
- companion memory tables beyond `companion_profiles`

Port with new Alembic revisions + FastAPI routers; do not resurrect archive SQL as runtime schema.

Related: [ARCHITECTURE.md](ARCHITECTURE.md) · [API.md](API.md) · [GAME_LOOP.md](GAME_LOOP.md)
