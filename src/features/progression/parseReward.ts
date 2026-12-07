import type {
  CelebrationTier,
  ProgressionEvent,
  ProgressionSource,
  RewardLike,
} from "./types";

function asObj(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function asNum(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value))) {
    return Number(value);
  }
  return null;
}

function asBool(value: unknown): boolean {
  return value === true || value === "true";
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(String).filter(Boolean);
  }
  return [];
}

function pickTier(input: {
  duplicate: boolean;
  leveledUp: boolean;
  allDailyGoalsDone: boolean;
  newAchievements: string[];
  newLocations: string[];
  newWorlds: string[];
  xpAwarded: number;
  justCompletedGoal: boolean;
}): CelebrationTier {
  if (input.duplicate && input.xpAwarded === 0) return "none";
  if (
    input.leveledUp ||
    input.allDailyGoalsDone ||
    input.newAchievements.length > 0 ||
    input.newLocations.length > 0 ||
    input.newWorlds.length > 0
  ) {
    return "major";
  }
  if (input.xpAwarded > 0 || input.justCompletedGoal) return "interface";
  return "micro";
}

function pickOwl(tier: CelebrationTier, leveledUp: boolean, allDaily: boolean) {
  if (tier === "major") {
    if (allDaily || leveledUp) return "celebrating" as const;
    return "excited" as const;
  }
  if (tier === "interface") return "happy" as const;
  if (tier === "micro") return "happy" as const;
  return "idle" as const;
}

function headlineFor(event: Omit<ProgressionEvent, "id" | "createdAt" | "headline" | "body" | "owlState" | "tier"> & { tier: CelebrationTier }): {
  headline: string;
  body: string;
} {
  if (event.duplicate && event.xpAwarded === 0) {
    return {
      headline: "Already counted",
      body: "This progress was already saved — no double rewards.",
    };
  }
  if (event.allDailyGoalsDone) {
    return {
      headline: "All daily goals done",
      body: "A full soft day. Your calendar path turns sage.",
    };
  }
  if (event.leveledUp) {
    return {
      headline: `Level ${event.level}`,
      body:
        event.newLocations.length || event.newWorlds.length
          ? "New places opened on the compass map."
          : "Your owl grows with you — check the nest.",
    };
  }
  if (event.newAchievements.length > 0) {
    return {
      headline: "Achievement unlocked",
      body: "A quiet badge for real effort — open Achievements anytime.",
    };
  }
  if (event.newLocations.length > 0 || event.newWorlds.length > 0) {
    return {
      headline: "World expanded",
      body: "Open the compass to visit a newly unlocked place.",
    };
  }
  if (event.xpAwarded > 0) {
    return {
      headline: "Progress saved",
      body: `+${event.xpAwarded} XP${event.coinsAwarded ? ` · +${event.coinsAwarded} coins` : ""} on the server ledger.`,
    };
  }
  return {
    headline: "Logged",
    body: "Kept on your account.",
  };
}

/**
 * Normalize RPC jsonb (goal / habit / focus / shop) into a UI progression event.
 * XP/coins always come from the payload — never invented locally.
 */
export function parseRewardResult(
  raw: RewardLike,
  opts: {
    source: ProgressionSource;
    previousLevel: number | null;
    allDailyGoalsDone?: boolean;
  },
): ProgressionEvent | null {
  if (raw && typeof raw === "object" && "queued" in raw) {
    return {
      id: `queued-${Date.now()}`,
      source: opts.source,
      duplicate: false,
      xpAwarded: 0,
      coinsAwarded: 0,
      level: opts.previousLevel,
      previousLevel: opts.previousLevel,
      leveledUp: false,
      justCompletedGoal: false,
      allDailyGoalsDone: false,
      newAchievements: [],
      newLocations: [],
      newWorlds: [],
      tier: "micro",
      owlState: "thinking",
      headline: "Saved offline",
      body: "Will sync when you are online. XP stays server-side.",
      createdAt: new Date().toISOString(),
    };
  }

  const data = asObj(raw);
  if (!data) return null;

  const side = asObj(data.side_effects);
  const achievements = asObj(data.achievements);
  const unlocked = asStringArray(
    achievements?.unlocked ?? data.new_achievements,
  );

  const level = asNum(data.level);
  const prevFromPayload = asNum(data.prev_level);
  const previousLevel = prevFromPayload ?? opts.previousLevel;
  const leveledUp =
    level != null && previousLevel != null && level > previousLevel;

  const xpAwarded =
    asNum(data.xp_awarded) ?? asNum(data.xp_delta) ?? 0;
  const coinsAwarded =
    asNum(data.coins_awarded) ?? asNum(data.coin_delta) ?? 0;

  const eventCore = {
    source: opts.source,
    duplicate: asBool(data.duplicate),
    xpAwarded,
    coinsAwarded,
    level,
    previousLevel,
    leveledUp,
    justCompletedGoal: asBool(data.just_completed),
    allDailyGoalsDone: Boolean(opts.allDailyGoalsDone),
    newAchievements: unlocked,
    newLocations: asStringArray(side?.new_locations ?? data.new_locations),
    newWorlds: asStringArray(side?.new_worlds ?? data.new_worlds),
  };

  const tier = pickTier(eventCore);
  const owlState = pickOwl(
    tier,
    eventCore.leveledUp,
    eventCore.allDailyGoalsDone,
  );
  const copy = headlineFor({ ...eventCore, tier });

  return {
    id: `${opts.source}-${Date.now()}`,
    ...eventCore,
    tier,
    owlState,
    ...copy,
    createdAt: new Date().toISOString(),
  };
}
