# Morrow game loop (integration)

Personal growth adventure: **effort → server reward once → UI reacts**. Mood never grants XP. Inactivity never punishes.

## Source of truth

FastAPI operations (`complete_goal`, `complete_habit`, `finish_focus_session`, `purchase_shop_item`, `award_activity_reward`) own XP, coins, level, achievements, and world unlocks. The client **never invents balances**.

Idempotency keys prevent double pay. Duplicate RPC responses surface as “Already counted” (`tier: none` / micro).

## Client pipeline

```
RPC success
  → useProgressionFeedback.report(raw, source)
  → invalidateProgressionQueries (Home, progress, calendar, challenges, world, inventory, companion…)
  → parseRewardResult (xp/coins/level/unlocks from payload + cached previous level)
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

## Celebration tiers

| Tier | When |
| --- | --- |
| `none` / `micro` | Duplicate, offline queue, equip/place |
| `interface` | Normal XP award (habit/focus/goal complete) |
| `major` | Level-up, achievement unlock, all daily goals green, new world/location |

Major celebrations are **not** fired on every tap.

## Daily goals → calendar

`goal_day_statuses` drives G/Y/R. Completing the last daily goal runs a calendar check; `allDailyGoalsDone` upgrades the event to major + celebrating owl.

## Journeys (entry points)

Onboarding → Home CTA “Create a goal” → Progress + on Goals → toast/owl → Shop empty CTA → purchase/equip → place decor on nest → level unlocks appear on Home “Next on the map” + compass.

## Reduced motion

System accessibility **or** Settings → Reduce motion (`useMotionPreference`). See `docs/UI_MOTION.md`.
