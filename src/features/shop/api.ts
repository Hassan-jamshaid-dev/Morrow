import {
  api,
  type CompanionProfile,
  type InventoryItem,
  type ShopItem,
} from "@/lib/api";

export async function listShopItems(): Promise<ShopItem[]> {
  const { data, error } = await api
    .from("shop_items")
    .select("*")
    .eq("is_available", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listInventory(userId: string): Promise<InventoryItem[]> {
  const { data, error } = await api
    .from("inventory")
    .select("*")
    .eq("user_id", userId)
    .order("acquired_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function purchaseShopItem(itemId: string) {
  const { data, error } = await api.rpc("purchase_shop_item", {
    p_item_id: itemId,
  });
  if (error) throw error;
  return data;
}

export async function equipItem(itemId: string): Promise<CompanionProfile> {
  const { data, error } = await api.rpc<CompanionProfile>("equip_item", {
    p_item_id: itemId,
  });
  if (error) throw error;
  return data;
}

export async function unequipSlot(
  slot: "outfit" | "accessory" | "background",
): Promise<CompanionProfile> {
  const { data, error } = await api.rpc<CompanionProfile>("unequip_slot", {
    p_slot: slot === "accessory" ? "outfit" : slot,
  });
  if (error) throw error;
  return data;
}
