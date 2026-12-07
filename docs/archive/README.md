# Archive (non-runtime)

This folder holds **historical** artifacts that are no longer applied by the running app.

## `postgres-migrations/`

SQL migrations from the earlier Supabase / Postgres era (RLS policies, broader game-world schema, seed data for worlds such as Willow Vale / Starfall Ridge, achievements, etc.).

**Do not** run these against a fresh Morrow FastAPI database. Runtime schema is owned by Alembic:

```bash
cd backend
alembic upgrade head
```

Use this archive only as reference when porting remaining product surfaces (world, wellness, groups, achievements, …) onto FastAPI + Alembic.

There is no `supabase/` directory in the current repository; Supabase is not a runtime dependency.
