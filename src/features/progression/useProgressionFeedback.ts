import { fetchGoalDayStatuses } from "@/features/goals/api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { useCelebrationBus } from "./celebrationBus";
import { invalidateProgressionQueries } from "./invalidate";
import { parseRewardResult } from "./parseReward";
import type { ProgressionEvent, ProgressionSource, RewardLike } from "./types";

function readCachedLevel(queryClient: ReturnType<typeof useQueryClient>, userId?: string) {
  const data = queryClient.getQueryData<{ level?: number }>([
    "player-progress",
    userId,
  ]);
  return data?.level ?? null;
}

async function todayAllDailyGoalsDone(): Promise<boolean> {
  const now = new Date();
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
  )
    .toISOString()
    .slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  try {
    const rows = await fetchGoalDayStatuses(monthStart);
    const match = rows.find((row) => row.day === today || row.day.startsWith(today));
    return match?.status === "green";
  } catch {
    return false;
  }
}

/**
 * Shared post-RPC feedback: invalidate caches, parse reward, drive owl + burst.
 * Call from goal/habit/focus/shop mutation success handlers.
 */
export function useProgressionFeedback() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const publish = useCelebrationBus((s) => s.publish);

  const report = useCallback(
    async (
      raw: RewardLike,
      source: ProgressionSource,
      options?: { skipDailyCheck?: boolean },
    ): Promise<ProgressionEvent | null> => {
      const previousLevel = readCachedLevel(queryClient, user?.id);

      let allDailyGoalsDone = false;
      const parsedPreview = parseRewardResult(raw, {
        source,
        previousLevel,
      });

      if (
        !options?.skipDailyCheck &&
        source === "goal" &&
        parsedPreview &&
        (parsedPreview.justCompletedGoal || !parsedPreview.duplicate)
      ) {
        // Invalidate first so calendar RPC sees fresh completions
        invalidateProgressionQueries(queryClient);
        allDailyGoalsDone = await todayAllDailyGoalsDone();
      } else {
        invalidateProgressionQueries(queryClient);
      }

      const event = parseRewardResult(raw, {
        source,
        previousLevel,
        allDailyGoalsDone,
      });

      if (event) {
        // Re-tier if all-daily flipped to major
        if (allDailyGoalsDone && event.tier !== "major" && !event.duplicate) {
          event.tier = "major";
          event.allDailyGoalsDone = true;
          event.owlState = "celebrating";
          event.headline = "All daily goals done";
          event.body = "A full soft day. Your calendar path turns sage.";
        }
        publish(event);
      }

      return event;
    },
    [publish, queryClient, user?.id],
  );

  return { report };
}
