import { useMutation, useQuery, useQueryClient, onlineManager } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useMutationQueue } from "@/features/offline/mutationQueue";
import { useProgressionFeedback } from "@/features/progression/useProgressionFeedback";
import { AnalyticsEvents } from "@/lib/analytics";
import { readJson, writeJson } from "@/lib/storage";

import * as api from "./api";

export function useHabits() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["habits", user?.id],
    queryFn: () => api.listHabits(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useHabit(habitId: string | undefined) {
  return useQuery({
    queryKey: ["habit", habitId],
    queryFn: () => api.getHabit(habitId!),
    enabled: Boolean(habitId),
  });
}

export function useHabitCompletions(habitId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["habit-completions", user?.id, habitId ?? "all"],
    queryFn: () => api.listHabitCompletions(user!.id, habitId),
    enabled: Boolean(user?.id),
  });
}

export function useHabitMutations() {
  const queryClient = useQueryClient();
  const enqueue = useMutationQueue((s) => s.enqueue);
  const { report } = useProgressionFeedback();

  const softInvalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["habits"] });
    queryClient.invalidateQueries({ queryKey: ["habit"] });
    queryClient.invalidateQueries({ queryKey: ["habit-completions"] });
  };

  return {
    createHabit: useMutation({
      mutationFn: api.createHabit,
      onSuccess: softInvalidate,
    }),
    updateHabit: useMutation({
      mutationFn: ({
        id,
        patch,
      }: {
        id: string;
        patch: Parameters<typeof api.updateHabit>[1];
      }) => api.updateHabit(id, patch),
      onSuccess: softInvalidate,
    }),
    deleteHabit: useMutation({
      mutationFn: api.deleteHabit,
      onSuccess: softInvalidate,
    }),
    completeHabit: useMutation({
      mutationFn: async (input: Parameters<typeof api.completeHabit>[0]) => {
        const completionDate =
          input.completionDate ?? new Date().toISOString().slice(0, 10);
        const idempotencyKey =
          input.idempotencyKey ??
          `habit:${input.habitId}:${completionDate}`;
        if (!onlineManager.isOnline()) {
          enqueue({
            id: idempotencyKey,
            type: "complete_habit",
            habitId: input.habitId,
            completionDate,
            idempotencyKey,
            createdAt: new Date().toISOString(),
          });
          return { queued: true, idempotencyKey };
        }
        return api.completeHabit({ ...input, completionDate, idempotencyKey });
      },
      onSuccess: async (result) => {
        const seen = await readJson<boolean>("morrow-first-habit");
        if (!seen) {
          AnalyticsEvents.firstHabit();
          await writeJson("morrow-first-habit", true);
        }
        await report(result as Record<string, unknown>, "habit", {
          skipDailyCheck: true,
        });
      },
    }),
  };
}
