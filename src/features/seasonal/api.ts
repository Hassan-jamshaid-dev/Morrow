import {
  api,
  type EventChallenge,
  type SeasonalEvent,
  type UserEventProgress,
} from "@/lib/api";

export async function listActiveEvents(): Promise<SeasonalEvent[]> {
  const now = new Date().toISOString();
  const { data, error } = await api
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
  const { data, error } = await api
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
  const { data, error } = await api
    .from("user_event_progress")
    .select("*")
    .eq("user_id", userId);
  if (error) throw error;
  return data ?? [];
}

export async function completeEventChallenge(challengeId: string) {
  const { data, error } = await api.rpc("complete_event_challenge", {
    p_challenge_id: challengeId,
  });
  if (error) throw error;
  return data;
}
