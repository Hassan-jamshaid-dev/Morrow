import { supabase, type FocusSession } from "@/lib/supabase";

export async function getActiveFocusSession(
  userId: string,
): Promise<FocusSession | null> {
  const { data, error } = await supabase
    .from("focus_sessions")
    .select("*")
    .eq("user_id", userId)
    .in("status", ["active", "paused"])
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listFocusHistory(
  userId: string,
): Promise<FocusSession[]> {
  const { data, error } = await supabase
    .from("focus_sessions")
    .select("*")
    .eq("user_id", userId)
    .in("status", ["completed", "cancelled"])
    .order("started_at", { ascending: false })
    .limit(40);
  if (error) throw error;
  return data ?? [];
}

export async function startFocusSession(input: {
  plannedSeconds: number;
  subjectId?: string | null;
  idempotencyKey?: string;
}): Promise<FocusSession> {
  const { data, error } = await supabase.rpc<FocusSession>("start_focus_session", {
    p_planned_seconds: input.plannedSeconds,
    p_subject_id: input.subjectId ?? undefined,
    p_idempotency_key: input.idempotencyKey,
  });
  if (error) throw error;
  return data;
}

export async function pauseFocusSession(sessionId: string): Promise<FocusSession> {
  const { data, error } = await supabase.rpc<FocusSession>("pause_focus_session", {
    p_session_id: sessionId,
  });
  if (error) throw error;
  return data;
}

export async function resumeFocusSession(sessionId: string): Promise<FocusSession> {
  const { data, error } = await supabase.rpc<FocusSession>("resume_focus_session", {
    p_session_id: sessionId,
  });
  if (error) throw error;
  return data;
}

export async function finishFocusSession(input: {
  sessionId: string;
  idempotencyKey?: string;
}) {
  const { data, error } = await supabase.rpc("finish_focus_session", {
    p_session_id: input.sessionId,
    p_idempotency_key: input.idempotencyKey,
  });
  if (error) throw error;
  return data;
}

export async function cancelFocusSession(sessionId: string): Promise<FocusSession> {
  const { data, error } = await supabase.rpc<FocusSession>("cancel_focus_session", {
    p_session_id: sessionId,
  });
  if (error) throw error;
  return data;
}

export function computeElapsedSeconds(session: FocusSession, now = Date.now()): number {
  const started = new Date(session.started_at).getTime();
  let end = now;
  let pauseExtra = session.accumulated_pause_seconds ?? 0;

  if (session.status === "paused" && session.paused_at) {
    end = new Date(session.paused_at).getTime();
  } else if (session.ended_at) {
    end = new Date(session.ended_at).getTime();
  }

  const raw = Math.max(0, Math.floor((end - started) / 1000) - pauseExtra);
  return Math.min(raw, session.planned_seconds);
}
