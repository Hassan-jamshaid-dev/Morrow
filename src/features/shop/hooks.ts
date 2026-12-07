import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useProgressionFeedback } from "@/features/progression/useProgressionFeedback";
import { useCelebrationBus } from "@/features/progression/celebrationBus";

import * as api from "./api";

export function useShopItems() {
  return useQuery({
    queryKey: ["shop-items"],
    queryFn: api.listShopItems,
    staleTime: 60_000,
  });
}

export function useInventory() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["inventory", user?.id],
    queryFn: () => api.listInventory(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useShopMutations() {
  const queryClient = useQueryClient();
  const { report } = useProgressionFeedback();
  const setOwlState = useCelebrationBus((s) => s.setOwlState);

  const softInventory = () => {
    queryClient.invalidateQueries({ queryKey: ["inventory"] });
    queryClient.invalidateQueries({ queryKey: ["companion"] });
    queryClient.invalidateQueries({ queryKey: ["player-progress"] });
    queryClient.invalidateQueries({ queryKey: ["transactions"] });
    queryClient.invalidateQueries({ queryKey: ["user-achievements"] });
    queryClient.invalidateQueries({ queryKey: ["home-placements"] });
  };

  return {
    purchase: useMutation({
      mutationFn: api.purchaseShopItem,
      onSuccess: async (result) => {
        await report(result as Record<string, unknown>, "shop", {
          skipDailyCheck: true,
        });
        setOwlState("curious");
      },
    }),
    equip: useMutation({
      mutationFn: api.equipItem,
      onSuccess: async () => {
        softInventory();
        setOwlState("happy");
        useCelebrationBus.getState().publish({
          id: `equip-${Date.now()}`,
          source: "equip",
          duplicate: false,
          xpAwarded: 0,
          coinsAwarded: 0,
          level: null,
          previousLevel: null,
          leveledUp: false,
          justCompletedGoal: false,
          allDailyGoalsDone: false,
          newAchievements: [],
          newLocations: [],
          newWorlds: [],
          tier: "micro",
          owlState: "happy",
          headline: "Equipped",
          body: "Your nest and companion reflect this look everywhere.",
          createdAt: new Date().toISOString(),
        });
      },
    }),
    unequip: useMutation({
      mutationFn: api.unequipSlot,
      onSuccess: softInventory,
    }),
  };
}
