import {
  supabase,
  type Achievement,
  type UserAchievement,
} from "@/lib/supabase";

export async function listAchievements(): Promise<Achievement[]> {
  const { data, error } = await supabase
    .from("achievements")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listUserAchievements(
  userId: string,
): Promise<UserAchievement[]> {
  const { data, error } = await supabase
    .from("user_achievements")
    .select("*")
    .eq("user_id", userId);
  if (error) throw error;
  return data ?? [];
}
