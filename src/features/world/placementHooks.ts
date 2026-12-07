import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCelebrationBus } from "@/features/progression/celebrationBus";
import { useInventory } from "@/features/shop/hooks";
import { useShopItems } from "@/features/shop/hooks";
import { useCurrentEnvironment } from "@/features/world/hooks";

import * as api from "./placements";

export function useHomePlacements() {
  const { user } = useAuth();
  const { location } = useCurrentEnvironment();
  return useQuery({
    queryKey: ["home-placements", user?.id, location?.id],
    queryFn: () => api.listPlacementsWithItems(user!.id, location?.id),
    enabled: Boolean(user?.id && location?.id),
  });
}

export function usePlaceableDecor() {
  const { data: inventory = [] } = useInventory();
  const { data: items = [] } = useShopItems();
  const ownedIds = new Set(inventory.map((row) => row.item_id));
  return items.filter(
    (item) =>
      ownedIds.has(item.id) &&
      (item.equip_slot === "accessory" || item.category === "accessory"),
  );
}

export function usePlacementMutations() {
  const { user } = useAuth();
  const { location } = useCurrentEnvironment();
  const queryClient = useQueryClient();
  const publish = useCelebrationBus((s) => s.publish);
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["home-placements"] });

  return {
    place: useMutation({
      mutationFn: (itemId: string) =>
        api.placeDecoration({
          userId: user!.id,
          locationId: location!.id,
          itemId,
          positionX: 0.2 + Math.random() * 0.6,
          positionY: 0.65 + Math.random() * 0.2,
        }),
      onSuccess: () => {
        invalidate();
        publish({
          id: `place-${Date.now()}`,
          source: "placement",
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
          headline: "Nest updated",
          body: "Decoration placed in your current home.",
          createdAt: new Date().toISOString(),
        });
      },
    }),
    remove: useMutation({
      mutationFn: api.removeDecoration,
      onSuccess: invalidate,
    }),
  };
}
