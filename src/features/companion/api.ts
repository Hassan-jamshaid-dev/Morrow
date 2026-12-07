import { supabase, type CompanionProfile, type ShopItem } from "@/lib/supabase";

export async function fetchCompanion(
  userId: string,
): Promise<CompanionProfile | null> {
  const { data, error } = await supabase
    .from("companion_profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchShopItem(id: string | null | undefined): Promise<ShopItem | null> {
  if (!id) return null;
  const { data, error } = await supabase
    .from("shop_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
