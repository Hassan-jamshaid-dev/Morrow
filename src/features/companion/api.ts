import { api, type CompanionProfile, type ShopItem } from "@/lib/api";

export async function fetchCompanion(
  userId: string,
): Promise<CompanionProfile | null> {
  const { data, error } = await api
    .from("companion_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchShopItem(id: string | null | undefined): Promise<ShopItem | null> {
  if (!id) return null;
  const { data, error } = await api
    .from("shop_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
