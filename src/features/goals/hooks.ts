import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { onlineManager } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useMutationQueue } from "@/features/offline/mutationQueue";
import { useProgressionFeedback } from "@/features/progression/useProgressionFeedback";

import * as api from "./api";

export function useGoals() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["goals", user?.id],
    queryFn: () => api.listGoals(user!.id),
    enabled: Boolean(user?.id),
    staleTime: 15_000,
    gcTime: 1000 * 60 * 60,
  });
}

export function useGoalCompletions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["goal-completions", user?.id],
    queryFn: () => api.listGoalCompletions(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useGoalCalendar(monthStartIso: string) {
  return useQuery({
    queryKey: ["goal-calendar", monthStartIso],
    queryFn: () => api.fetchGoalDayStatuses(monthStartIso),
  });
}

export function useGoalMutations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const enqueue = useMutationQueue((s) => s.enqueue);
  const { report } = useProgressionFeedback();

  const softInvalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["goals"] });
    queryClient.invalidateQueries({ queryKey: ["goal-completions"] });
    queryClient.invalidateQueries({ queryKey: ["goal-calendar"] });
  };

  return {
    create: useMutation({
      mutationFn: (input: {
        title: string;
        cadence: "daily" | "weekly" | "monthly";
        description?: string;
        targetCount?: number;
      }) =>
        api.createGoal({
          userId: user!.id,
          ...input,
        }),
      onSuccess: softInvalidate,
    }),
    archive: useMutation({
      mutationFn: api.archiveGoal,
      onSuccess: softInvalidate,
    }),
    complete: useMutation({
      mutationFn: async (goalId: string) => {
        const idempotencyKey = `goal:${goalId}:${new Date().toISOString().slice(0, 10)}`;
        if (!onlineManager.isOnline()) {
          enqueue({
            id: idempotencyKey,
            type: "complete_goal",
            goalId,
            idempotencyKey,
            createdAt: new Date().toISOString(),
          });
          return { queued: true, idempotencyKey };
        }
        return api.completeGoal(goalId, idempotencyKey);
      },
      onSuccess: async (result) => {
        await report(result as Record<string, unknown>, "goal");
      },
    }),
  };
}
