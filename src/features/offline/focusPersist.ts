import { readJson, removeKey, writeJson } from "@/lib/storage";

const KEY = "morrow-active-focus";

export type PersistedFocus = {
  sessionId: string;
  plannedSeconds: number;
  startedAt: string;
  status: "active" | "paused";
};

export async function saveActiveFocus(session: PersistedFocus) {
  await writeJson(KEY, session);
}

export async function loadActiveFocus(): Promise<PersistedFocus | null> {
  return readJson<PersistedFocus>(KEY);
}

export async function clearActiveFocus() {
  await removeKey(KEY);
}
