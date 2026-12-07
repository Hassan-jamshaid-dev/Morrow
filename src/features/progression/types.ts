import type { OwlState } from "@/features/companion/components/AnimatedOwl";

/** Motion intensity — only major for rare milestones */
export type CelebrationTier = "none" | "micro" | "interface" | "major";

export type ProgressionSource =
  | "goal"
  | "habit"
  | "focus"
  | "shop"
  | "equip"
  | "placement"
  | "world"
  | "generic";

export type ProgressionEvent = {
  id: string;
  source: ProgressionSource;
  duplicate: boolean;
  /** Server-reported XP for this action (0 if none / duplicate) */
  xpAwarded: number;
  coinsAwarded: number;
  level: number | null;
  previousLevel: number | null;
  leveledUp: boolean;
  justCompletedGoal: boolean;
  allDailyGoalsDone: boolean;
  newAchievements: string[];
  newLocations: string[];
  newWorlds: string[];
  tier: CelebrationTier;
  owlState: OwlState;
  headline: string;
  body: string;
  createdAt: string;
};

export type RewardLike = Record<string, unknown> | null | undefined;
