import {
  supabase,
  type EventChallenge,
  type SeasonalEvent,
  type UserEventProgress,
} from "@/lib/supabase";

export async function listActiveEvents(): Promise<SeasonalEvent[]> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("seasonal_events")
    .select("*")
    .eq("is_active", true)
    .lte("starts_at", now)
    .gte("ends_at", now)
    .order("starts_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function listEventChallenges(
  eventId: string,
): Promise<EventChallenge[]> {
  const { data, error } = await supabase
    .from("event_challenges")
    .select("*")
    .eq("event_id", eventId)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listMyEventProgress(
  userId: string,
): Promise<UserEventProgress[]> {
  const { data, error } = await supabase
    .from("user_event_progress")
    .select("*")
    .eq("user_id", userId);
  if (error) throw error;
  return data ?? [];
}

export async function completeEventChallenge(challengeId: string) {
  const { data, error } = await supabase.rpc("complete_event_challenge", {
    p_challenge_id: challengeId,
  });
  if (error) throw error;
  return data;
}
