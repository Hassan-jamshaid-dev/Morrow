import { supabase, type Subject, type Task, type TaskSubtask } from "@/lib/supabase";

import { endOfDay, startOfDay } from "./dates";

export async function listSubjects(userId: string): Promise<Subject[]> {
  const { data, error } = await supabase
    .from("subjects")
    .select("*")
    .eq("user_id", userId)
    .eq("archived", false)
    .order("name");
  if (error) throw error;
  return data ?? [];
}

export async function createSubject(input: {
  userId: string;
  name: string;
  color?: string;
}): Promise<Subject> {
  const { data, error } = await supabase
    .from("subjects")
    .insert({
      user_id: input.userId,
      name: input.name.trim(),
      color: input.color ?? "#B8A6D9",
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function updateSubject(
  id: string,
  patch: Partial<Pick<Subject, "name" | "color" | "archived">>,
): Promise<Subject> {
  const { data, error } = await supabase
    .from("subjects")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function listTasks(userId: string, opts?: {
  from?: Date;
  to?: Date;
  status?: Task["status"];
}): Promise<Task[]> {
  let query = supabase.from("tasks").select("*").eq("user_id", userId);

  if (opts?.status) {
    query = query.eq("status", opts.status);
  }
  if (opts?.from) {
    query = query.gte("due_at", startOfDay(opts.from).toISOString());
  }
  if (opts?.to) {
    query = query.lte("due_at", endOfDay(opts.to).toISOString());
  }

  const { data, error } = await query.order("due_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getTask(id: string): Promise<Task | null> {
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createTask(input: {
  userId: string;
  title: string;
  notes?: string;
  subjectId?: string | null;
  dueAt?: string | null;
  priority?: Task["priority"];
}): Promise<Task> {
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      user_id: input.userId,
      title: input.title.trim(),
      notes: input.notes?.trim() || null,
      subject_id: input.subjectId ?? null,
      due_at: input.dueAt ?? null,
      priority: input.priority ?? "medium",
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function updateTask(
  id: string,
  patch: Partial<
    Pick<
      Task,
      | "title"
      | "notes"
      | "subject_id"
      | "due_at"
      | "priority"
      | "status"
      | "completed_at"
    >
  >,
): Promise<Task> {
  const { data, error } = await supabase
    .from("tasks")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function completeTask(id: string): Promise<Task> {
  return updateTask(id, {
    status: "completed",
    completed_at: new Date().toISOString(),
  });
}

export async function reopenTask(id: string): Promise<Task> {
  return updateTask(id, {
    status: "open",
    completed_at: null,
  });
}

export async function rescheduleTask(id: string, dueAt: string | null): Promise<Task> {
  return updateTask(id, { due_at: dueAt });
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}

export async function listSubtasks(taskId: string): Promise<TaskSubtask[]> {
  const { data, error } = await supabase
    .from("task_subtasks")
    .select("*")
    .eq("task_id", taskId)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function createSubtask(input: {
  userId: string;
  taskId: string;
  title: string;
  sortOrder?: number;
}): Promise<TaskSubtask> {
  const { data, error } = await supabase
    .from("task_subtasks")
    .insert({
      user_id: input.userId,
      task_id: input.taskId,
      title: input.title.trim(),
      sort_order: input.sortOrder ?? 0,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function toggleSubtask(
  id: string,
  isCompleted: boolean,
): Promise<TaskSubtask> {
  const { data, error } = await supabase
    .from("task_subtasks")
    .update({ is_completed: isCompleted })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteSubtask(id: string): Promise<void> {
  const { error } = await supabase.from("task_subtasks").delete().eq("id", id);
  if (error) throw error;
}
