# Game loop

Personal growth adventure: **effort → server reward once → UI reacts**. Mood never grants XP. Inactivity never punishes the owl.

## Source of truth

FastAPI operations for habits, goals, focus finish, shop purchase, task completion, and `/api/rewards/award` own XP, coins, and level on `player_progress`. The client **never invents balances**.

Achievement evaluation and world unlock side effects still have mobile UI / client mappings; they are **not** fully mounted on the current FastAPI + Alembic schema — see the root README roadmap.

Idempotency keys prevent double pay. Duplicate responses surface as “Already counted” (`tier: none` when XP is 0).

## Server formulas

Implemented in `backend/app/services/rewards.py`:

| Concept | Code |
| --- | --- |
| Level from total XP | Walk `needed = 100 + 25*(level-1)` until XP exhausted; cap level **500** |
| Habit difficulty | easy 10/5, medium 20/10, hard 35/15 |
| Goal complete | 25 XP / 10 coins |
| Task complete | 15 XP / 5 coins (`planner.py`) |
| Focus | elapsed &lt; 60s → 0; else XP=`min(minutes,120)`, coins=`min(minutes//2,60)` |
| Skill mapping | habit→`personal_growth`, focus→`focus`, task→`knowledge`, goal→`balance` |
| Shop | `coin_delta` negative; no XP |

`award_activity_reward`:

1. Require non-empty `idempotency_key`
2. `SELECT … FOR UPDATE` on `player_progress`
3. If key exists → return duplicate snapshot
4. Insert `transactions` row (unique key); on IntegrityError re-read duplicate
5. Apply XP/coins, recompute level, bump skill XP
6. Return `{ duplicate, transaction_id, xp_delta, coin_delta, level, total_xp, coins, skill_* }`

UI bars use the same curve in `src/features/progress/levels.ts` (`xpToAdvanceFrom`, `levelProgress`) for display only.

## Client pipeline

```
RPC success
  → useProgressionFeedback.report(raw, source)
  → invalidateProgressionQueries
  → parseRewardResult (xp/coins/level/unlock fields + cached previous level)
  → celebrationBus.publish (owl mood + toast tier)
  → ProgressionHost (RewardBurst + headline)
  → HomeProgressStrip / ProgressBar refetch animated values
```

Key modules:

- `src/features/progression/useProgressionFeedback.ts`
- `src/features/progression/celebrationBus.ts`
- `src/features/progression/invalidate.ts`
- `src/features/progression/parseReward.ts`
- `src/features/progression/ProgressionHost.tsx`
- `src/components/ui/RewardBurst.tsx`

```mermaid
flowchart TD
  A[Habit / goal / focus / task / shop success] --> B[useProgressionFeedback.report]
  B --> C[invalidateProgressionQueries]
  B --> D[parseRewardResult]
  D --> E{tier}
  E -->|none| F[Already counted / silent]
  E -->|micro| G[Soft feedback]
  E -->|interface| H[RewardBurst + happy owl]
  E -->|major| I[Burst + celebrating owl]
  H --> J[HomeProgressStrip]
  I --> J
```

## Celebration tiers

From `parseReward.ts` `pickTier`:

| Tier | When |
| --- | --- |
| `none` | Duplicate with zero XP |
| `micro` | Low-signal successes (equip/place-style paths when no XP) |
| `interface` | Normal XP award or goal completion |
| `major` | Level-up, achievement/location/world unlock fields present, or all daily goals green |

Major celebrations are **not** fired on every tap. Achievement / world unlock fields may appear in the parser for forward compatibility even when those APIs are not mounted yet.

## Offline replay

`src/features/offline/mutationQueue.ts` persists `complete_habit`, `complete_goal`, and `create_task` with the **same** idempotency keys. `flushMutationQueue` never treats local XP as authoritative.

## Daily goals → calendar

`useProgressionFeedback` may call `fetchGoalDayStatuses` after awards; when today is green, `allDailyGoalsDone` upgrades the event toward major + celebrating owl. Calendar UI lives under `app/goals/calendar.tsx` / `HomeGoalCalendar`.

## Journeys (entry points that exist)

Onboarding → Home → create habit/goal → complete → toast/owl → Shop purchase/equip → progress strip updates. Compass / world / achievements screens exist as UI-ahead-of-API surfaces.

## Reduced motion

System accessibility **or** Settings → Reduce motion (`useMotionPreference`). See [UI_MOTION.md](UI_MOTION.md).

Related: [DATABASE.md](DATABASE.md) · [API.md](API.md) · [ARCHITECTURE.md](ARCHITECTURE.md)
