import {
  api,
  type PlayerProgress,
  type Skill,
  type Transaction,
} from "@/lib/api";

export async function fetchPlayerProgress(
  userId: string,
): Promise<PlayerProgress | null> {
  const { data, error } = await api
    .from("player_progress")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function fetchSkills(userId: string): Promise<Skill[]> {
  const { data, error } = await api
    .from("skills")
    .select("*")
    .eq("user_id", userId)
    .order("skill_type");
  if (error) throw error;
  return data ?? [];
}

export async function fetchRecentTransactions(
  userId: string,
  limit = 20,
): Promise<Transaction[]> {
  const { data, error } = await api
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
