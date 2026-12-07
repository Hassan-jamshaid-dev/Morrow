import type { Location, World } from "@/lib/supabase";

export type NextUnlockHint = {
  kind: "location" | "world";
  id: string;
  name: string;
  unlockLevel: number;
  levelsAway: number;
};

/** Next locked place by unlock_level — for Home milestone copy. */
export function nextUnlockHint(
  level: number,
  worlds: World[],
  locations: Location[],
  unlockedWorldIds: Set<string>,
  unlockedLocationIds: Set<string>,
): NextUnlockHint | null {
  const lockedWorlds = worlds
    .filter((w) => !unlockedWorldIds.has(w.id) && w.unlock_level > level)
    .sort((a, b) => a.unlock_level - b.unlock_level);
  const lockedLocs = locations
    .filter((l) => !unlockedLocationIds.has(l.id) && l.unlock_level > level)
    .sort((a, b) => a.unlock_level - b.unlock_level);

  const candidates: NextUnlockHint[] = [];
  if (lockedLocs[0]) {
    candidates.push({
      kind: "location",
      id: lockedLocs[0].id,
      name: lockedLocs[0].name,
      unlockLevel: lockedLocs[0].unlock_level,
      levelsAway: lockedLocs[0].unlock_level - level,
    });
  }
  if (lockedWorlds[0]) {
    candidates.push({
      kind: "world",
      id: lockedWorlds[0].id,
      name: lockedWorlds[0].name,
      unlockLevel: lockedWorlds[0].unlock_level,
      levelsAway: lockedWorlds[0].unlock_level - level,
    });
  }
  candidates.sort((a, b) => a.unlockLevel - b.unlockLevel);
  return candidates[0] ?? null;
}
