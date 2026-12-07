import { supabase, type Habit, type HabitCompletion } from "@/lib/supabase";

export async function listHabits(userId: string): Promise<Habit[]> {
  const { data, error } = await supabase
    .from("habits")
    .select("*")
    .eq("user_id", userId)
    .eq("archived", false)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getHabit(id: string): Promise<Habit | null> {
  const { data, error } = await supabase
    .from("habits")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createHabit(input: {
  userId: string;
  title: string;
  category?: string;
  frequency?: Habit["frequency"];
  scheduleDays?: number[];
  difficulty?: Habit["difficulty"];
  reminderTime?: string | null;
}): Promise<Habit> {
  const { data, error } = await supabase
    .from("habits")
    .insert({
      user_id: input.userId,
      title: input.title.trim(),
      category: input.category ?? "general",
      frequency: input.frequency ?? "daily",
      schedule_days: input.scheduleDays ?? [0, 1, 2, 3, 4, 5, 6],
      difficulty: input.difficulty ?? "medium",
      reminder_time: input.reminderTime ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function updateHabit(
  id: string,
  patch: Partial<
    Pick<
      Habit,
      | "title"
      | "category"
      | "frequency"
      | "schedule_days"
      | "difficulty"
      | "reminder_time"
      | "is_paused"
      | "archived"
    >
  >,
): Promise<Habit> {
  const { data, error } = await supabase
    .from("habits")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteHabit(id: string): Promise<void> {
  const { error } = await supabase
    .from("habits")
    .update({ archived: true })
    .eq("id", id);
  if (error) throw error;
}

export async function completeHabit(input: {
  habitId: string;
  completionDate?: string;
  idempotencyKey?: string;
}) {
  const { data, error } = await supabase.rpc("complete_habit", {
    p_habit_id: input.habitId,
    p_completion_date: input.completionDate,
    p_idempotency_key: input.idempotencyKey,
  });
  if (error) throw error;
  return data;
}

export async function listHabitCompletions(
  userId: string,
  habitId?: string,
): Promise<HabitCompletion[]> {
  let query = supabase
    .from("habit_completions")
    .select("*")
    .eq("user_id", userId)
    .order("completion_date", { ascending: false })
    .limit(60);

  if (habitId) {
    query = query.eq("habit_id", habitId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}
