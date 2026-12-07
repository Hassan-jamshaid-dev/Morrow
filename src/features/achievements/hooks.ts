import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import { listAchievements, listUserAchievements } from "./api";

export function useAchievements() {
  const { user } = useAuth();
  const catalog = useQuery({
    queryKey: ["achievements"],
    queryFn: listAchievements,
    staleTime: 60_000,
  });
  const progress = useQuery({
    queryKey: ["user-achievements", user?.id],
    queryFn: () => listUserAchievements(user!.id),
    enabled: Boolean(user?.id),
  });

  const unlockedCount =
    progress.data?.filter((row) => row.unlocked_at).length ?? 0;

  return { catalog, progress, unlockedCount };
}
