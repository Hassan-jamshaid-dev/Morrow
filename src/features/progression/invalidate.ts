import type { QueryClient } from "@tanstack/react-query";

/** Shared TanStack invalidation after any server-authoritative reward path. */
export function invalidateProgressionQueries(
  queryClient: QueryClient,
  extras: string[] = [],
) {
  const keys = [
    "player-progress",
    "skills",
    "transactions",
    "goals",
    "goal-completions",
    "goal-calendar",
    "habits",
    "habit",
    "habit-completions",
    "focus-active",
    "focus-history",
    "user-achievements",
    "challenge-progress",
    "world-unlocks",
    "location-unlocks",
    "world-state",
    "companion",
    "inventory",
    "home-placements",
    "companions-unlocked",
    "event-progress",
    ...extras,
  ];

  for (const key of keys) {
    queryClient.invalidateQueries({ queryKey: [key] });
  }
}
