import { supabase, type Goal, type GoalCompletion } from "@/lib/supabase";

export async function listGoals(userId: string): Promise<Goal[]> {
  const { data, error } = await supabase
    .from("goals")
    .select("*")
    .eq("user_id", userId)
    .eq("archived", false)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createGoal(input: {
  userId: string;
  title: string;
  description?: string;
  cadence: Goal["cadence"];
  targetCount?: number;
  reminderEnabled?: boolean;
}): Promise<Goal> {
  const { data, error } = await supabase
    .from("goals")
    .insert({
      user_id: input.userId,
      title: input.title.trim(),
      description: input.description?.trim() ?? "",
      cadence: input.cadence,
      target_count: input.targetCount ?? 1,
      reminder_enabled: input.reminderEnabled ?? false,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function archiveGoal(id: string) {
  const { error } = await supabase
    .from("goals")
    .update({ archived: true })
    .eq("id", id);
  if (error) throw error;
}

export async function completeGoal(goalId: string, idempotencyKey?: string) {
  const { data, error } = await supabase.rpc("complete_goal", {
    p_goal_id: goalId,
    p_idempotency_key: idempotencyKey,
  });
  if (error) throw error;
  return data;
}

export async function listGoalCompletions(
  userId: string,
): Promise<GoalCompletion[]> {
  const { data, error } = await supabase
    .from("goal_completions")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(90);
  if (error) throw error;
  return data ?? [];
}

export async function fetchGoalDayStatuses(monthStart: string) {
  const { data, error } = await supabase.rpc("goal_day_statuses", {
    p_month_start: monthStart,
  });
  if (error) throw error;
  return (data ?? []) as { day: string; status: string }[];
}
