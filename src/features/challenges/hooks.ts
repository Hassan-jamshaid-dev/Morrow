import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import { currentPeriodKey, listChallengeProgress, listChallenges } from "./api";

export function useChallenges() {
  const { user } = useAuth();
  const catalog = useQuery({
    queryKey: ["challenges"],
    queryFn: listChallenges,
    staleTime: 60_000,
  });
  const progress = useQuery({
    queryKey: ["challenge-progress", user?.id],
    queryFn: () => listChallengeProgress(user!.id),
    enabled: Boolean(user?.id),
  });

  const rows =
    catalog.data?.map((challenge) => {
      const period = currentPeriodKey(challenge.cadence);
      const match = progress.data?.find(
        (row) =>
          row.challenge_id === challenge.id &&
          (challenge.cadence === "long_term" || row.period_key === period),
      );
      return {
        challenge,
        progress: match?.progress ?? 0,
        completedAt: match?.completed_at ?? null,
        periodKey: match?.period_key ?? period,
      };
    }) ?? [];

  return { catalog, progress, rows };
}
