import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import * as api from "./api";

export function useActiveSeason() {
  return useQuery({
    queryKey: ["seasonal-events-active"],
    queryFn: api.listActiveEvents,
  });
}

export function useEventChallenges(eventId: string | undefined) {
  return useQuery({
    queryKey: ["event-challenges", eventId],
    queryFn: () => api.listEventChallenges(eventId!),
    enabled: Boolean(eventId),
  });
}

export function useEventProgress() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["event-progress", user?.id],
    queryFn: () => api.listMyEventProgress(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useCompleteEventChallenge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.completeEventChallenge,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-progress"] });
      queryClient.invalidateQueries({ queryKey: ["player-progress"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}
