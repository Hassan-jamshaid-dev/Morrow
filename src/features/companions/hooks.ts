import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { usePlayerProgress } from "@/features/progress/hooks";

import * as api from "./api";

export function useCompanionCatalogue() {
  const { user } = useAuth();
  const { data: progress } = usePlayerProgress();
  const catalogue = useQuery({
    queryKey: ["companion-characters"],
    queryFn: api.listCompanionCharacters,
    enabled: Boolean(user?.id),
  });
  const unlocked = useQuery({
    queryKey: ["companions-unlocked", user?.id, progress?.level],
    queryFn: api.listUnlockedCompanions,
    enabled: Boolean(user?.id),
  });

  return { catalogue, unlocked, level: progress?.level ?? 1 };
}

export function useSetCompanion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.setActiveCompanion,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companion"] });
      queryClient.invalidateQueries({ queryKey: ["companions-unlocked"] });
    },
  });
}
