import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { clearActiveFocus } from "@/features/offline/focusPersist";
import { useProgressionFeedback } from "@/features/progression/useProgressionFeedback";
import { AnalyticsEvents } from "@/lib/analytics";
import { readJson, writeJson } from "@/lib/storage";

import * as api from "./api";

export function useActiveFocusSession() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["focus-active", user?.id],
    queryFn: () => api.getActiveFocusSession(user!.id),
    enabled: Boolean(user?.id),
    refetchInterval: 15_000,
  });
}

export function useFocusHistory() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["focus-history", user?.id],
    queryFn: () => api.listFocusHistory(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useFocusMutations() {
  const queryClient = useQueryClient();
  const { report } = useProgressionFeedback();

  const softInvalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["focus-active"] });
    queryClient.invalidateQueries({ queryKey: ["focus-history"] });
  };

  return {
    start: useMutation({
      mutationFn: api.startFocusSession,
      onSuccess: softInvalidate,
    }),
    pause: useMutation({
      mutationFn: api.pauseFocusSession,
      onSuccess: softInvalidate,
    }),
    resume: useMutation({
      mutationFn: api.resumeFocusSession,
      onSuccess: softInvalidate,
    }),
    finish: useMutation({
      mutationFn: api.finishFocusSession,
      onSuccess: async (result) => {
        await clearActiveFocus();
        const seen = await readJson<boolean>("morrow-first-focus");
        if (!seen) {
          AnalyticsEvents.firstFocus();
          await writeJson("morrow-first-focus", true);
        }
        await report(result as Record<string, unknown>, "focus", {
          skipDailyCheck: true,
        });
      },
    }),
    cancel: useMutation({
      mutationFn: api.cancelFocusSession,
      onSuccess: async () => {
        await clearActiveFocus();
        softInvalidate();
      },
    }),
  };
}
