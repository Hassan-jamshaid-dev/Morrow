import {
  supabase,
  type Challenge,
  type UserChallengeProgress,
} from "@/lib/supabase";

export async function listChallenges(): Promise<Challenge[]> {
  const { data, error } = await supabase
    .from("challenges")
    .select("*")
    .eq("is_active", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listChallengeProgress(
  userId: string,
): Promise<UserChallengeProgress[]> {
  const { data, error } = await supabase
    .from("user_challenge_progress")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** Current period key matching server challenge_period_key */
export function currentPeriodKey(cadence: Challenge["cadence"]): string {
  const now = new Date();
  if (cadence === "daily") {
    return now.toISOString().slice(0, 10);
  }
  if (cadence === "weekly") {
    // Approximate ISO week for display matching; server is source of truth
    const tmp = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const dayNum = tmp.getUTCDay() || 7;
    tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
    const week = Math.ceil(
      ((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7,
    );
    const year = tmp.getUTCFullYear();
    return `${year}-W${String(week).padStart(2, "0")}`;
  }
  return "lifetime";
}
