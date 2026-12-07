import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import {
  fetchPlayerProgress,
  fetchRecentTransactions,
  fetchSkills,
} from "./api";

export function usePlayerProgress() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["player-progress", user?.id],
    queryFn: () => fetchPlayerProgress(user!.id),
    enabled: Boolean(user?.id),
    staleTime: 10_000,
  });
}

export function useSkills() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["skills", user?.id],
    queryFn: () => fetchSkills(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useRecentTransactions() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["transactions", user?.id],
    queryFn: () => fetchRecentTransactions(user!.id),
    enabled: Boolean(user?.id),
  });
}
