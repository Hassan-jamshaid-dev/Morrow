import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import * as api from "./api";
import type { MoodId } from "./moods";

export function useWellbeingHistory() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["wellbeing", user?.id],
    queryFn: () => api.listWellbeingEntries(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useJournalEntries(search?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["journal", user?.id, search ?? ""],
    queryFn: () => api.listJournalEntries(user!.id, search),
    enabled: Boolean(user?.id),
  });
}

export function useJournalEntry(id?: string) {
  return useQuery({
    queryKey: ["journal-entry", id],
    queryFn: () => api.getJournalEntry(id!),
    enabled: Boolean(id),
  });
}

export function useWellnessMutations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return {
    checkIn: useMutation({
      mutationFn: (input: {
        mood: MoodId;
        reflection?: string;
        skipped?: boolean;
      }) =>
        api.createWellbeingEntry({
          userId: user!.id,
          ...input,
        }),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["wellbeing"] });
      },
    }),
    saveJournal: useMutation({
      mutationFn: (input: {
        id?: string;
        title: string;
        body: string;
        tags: string[];
      }) =>
        api.upsertJournalEntry({
          userId: user!.id,
          ...input,
        }),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["journal"] });
      },
    }),
    deleteJournal: useMutation({
      mutationFn: (id: string) => api.deleteJournalEntry(id, user!.id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["journal"] });
      },
    }),
    reflectionPrompt: useMutation({
      mutationFn: (theme?: string) => api.generateReflectionPrompt(theme),
    }),
  };
}
