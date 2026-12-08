export const INTEREST_OPTIONS = [
  {
    id: "studying",
    label: "Studying",
    bucket: "academic" as const,
  },
  {
    id: "productivity",
    label: "Productivity",
    bucket: "academic" as const,
  },
  {
    id: "habits",
    label: "Building Habits",
    bucket: "academic" as const,
  },
  {
    id: "self-care",
    label: "Self-care",
    bucket: "wellbeing" as const,
  },
  {
    id: "balance",
    label: "Finding Balance",
    bucket: "wellbeing" as const,
  },
] as const;

export type InterestId = (typeof INTEREST_OPTIONS)[number]["id"];

export const PACE_OPTIONS = [
  {
    id: "gentle",
    title: "Gentle",
    description: "1–2 goals a day — soft and steady.",
  },
  {
    id: "balanced",
    title: "Balanced",
    description: "3–4 goals — a comfortable rhythm.",
  },
  {
    id: "ambitious",
    title: "Ambitious",
    description: "5+ goals — when you feel ready.",
  },
] as const;

export type PaceId = (typeof PACE_OPTIONS)[number]["id"];

/** Legacy exports kept for any older imports */
export const ACADEMIC_GOAL_OPTIONS = [
  "Studying",
  "Productivity",
  "Building Habits",
] as const;

export const WELLBEING_GOAL_OPTIONS = [
  "Self-care",
  "Finding Balance",
] as const;

export const ROUTINE_OPTIONS = PACE_OPTIONS.map((option) => ({
  id: option.id,
  title: option.title,
  description: option.description,
}));
