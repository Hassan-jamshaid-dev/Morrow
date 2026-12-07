import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import { fetchCompanion, fetchShopItem } from "./api";

export function useCompanion() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["companion", user?.id],
    queryFn: () => fetchCompanion(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useEquippedCosmetics() {
  const { data: companion } = useCompanion();
  const outfit = useQuery({
    queryKey: ["shop-item", companion?.equipped_outfit_id],
    queryFn: () => fetchShopItem(companion?.equipped_outfit_id),
    enabled: Boolean(companion?.equipped_outfit_id),
  });
  const background = useQuery({
    queryKey: ["shop-item", companion?.equipped_background_id],
    queryFn: () => fetchShopItem(companion?.equipped_background_id),
    enabled: Boolean(companion?.equipped_background_id),
  });

  return {
    companion,
    outfit: outfit.data ?? null,
    background: background.data ?? null,
  };
}
