import { supabase, type JournalEntry, type WellbeingEntry } from "@/lib/supabase";

import type { MoodId } from "./moods";

export async function listWellbeingEntries(
  userId: string,
  limit = 30,
): Promise<WellbeingEntry[]> {
  const { data, error } = await supabase
    .from("wellbeing_entries")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function createWellbeingEntry(input: {
  userId: string;
  mood: MoodId;
  reflection?: string;
  skipped?: boolean;
}): Promise<WellbeingEntry> {
  const { data, error } = await supabase
    .from("wellbeing_entries")
    .insert({
      user_id: input.userId,
      mood: input.mood,
      reflection: input.reflection?.trim() || null,
      skipped: input.skipped ?? false,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function listJournalEntries(
  userId: string,
  search?: string,
): Promise<JournalEntry[]> {
  const { data, error } = await supabase
    .from("journal_entries")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw error;

  const rows = data ?? [];
  const needle = search?.trim().toLowerCase();
  if (!needle) return rows;

  return rows.filter((entry: JournalEntry) => {
    const hay = `${entry.title}\n${entry.body}\n${(entry.tags ?? []).join(" ")}`.toLowerCase();
    return hay.includes(needle);
  });
}

export async function getJournalEntry(id: string): Promise<JournalEntry | null> {
  const { data, error } = await supabase
    .from("journal_entries")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function upsertJournalEntry(input: {
  id?: string;
  userId: string;
  title: string;
  body: string;
  tags: string[];
}): Promise<JournalEntry> {
  if (input.id) {
    const { data, error } = await supabase
      .from("journal_entries")
      .update({
        title: input.title.trim(),
        body: input.body,
        tags: input.tags,
      })
      .eq("id", input.id)
      .eq("user_id", input.userId)
      .select("*")
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from("journal_entries")
    .insert({
      user_id: input.userId,
      title: input.title.trim(),
      body: input.body,
      tags: input.tags,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function deleteJournalEntry(id: string, userId: string) {
  const { error } = await supabase
    .from("journal_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function generateReflectionPrompt(theme?: string) {
  const { data, error } = await supabase.functions.invoke(
    "generate-reflection-prompt",
    { body: { theme } },
  );
  if (error) throw error;
  return data as {
    draft: { type: string; prompt: string; theme: string; fallback?: boolean };
    requires_approval: boolean;
    warning?: string;
  };
}
