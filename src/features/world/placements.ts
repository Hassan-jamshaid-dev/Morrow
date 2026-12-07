import {
  supabase,
  type HomePlacement,
  type ShopItem,
} from "@/lib/supabase";

export async function listHomePlacements(
  userId: string,
  locationId?: string | null,
): Promise<HomePlacement[]> {
  let query = supabase
    .from("home_placements")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (locationId) {
    query = query.eq("location_id", locationId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function placeDecoration(input: {
  userId: string;
  locationId: string;
  itemId: string;
  slot?: HomePlacement["slot"];
  positionX?: number;
  positionY?: number;
}): Promise<HomePlacement> {
  const { data, error } = await supabase
    .from("home_placements")
    .upsert(
      {
        user_id: input.userId,
        location_id: input.locationId,
        item_id: input.itemId,
        slot: input.slot ?? "decor",
        position_x: input.positionX ?? 0.5,
        position_y: input.positionY ?? 0.72,
      },
      { onConflict: "user_id,location_id,item_id" },
    )
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function removeDecoration(placementId: string) {
  const { error } = await supabase
    .from("home_placements")
    .delete()
    .eq("id", placementId);
  if (error) throw error;
}

export type PlacementWithItem = HomePlacement & { item?: ShopItem | null };

export async function listPlacementsWithItems(
  userId: string,
  locationId?: string | null,
): Promise<PlacementWithItem[]> {
  const placements = await listHomePlacements(userId, locationId);
  if (placements.length === 0) return [];
  const ids = [...new Set(placements.map((p) => p.item_id))];
  const { data: items, error } = await supabase
    .from("shop_items")
    .select("*")
    .in("id", ids);
  if (error) throw error;
  const map = new Map<string, ShopItem>(
    (items ?? []).map((item: ShopItem) => [item.id, item]),
  );
  return placements.map((p) => ({ ...p, item: map.get(p.item_id) ?? null }));
}
