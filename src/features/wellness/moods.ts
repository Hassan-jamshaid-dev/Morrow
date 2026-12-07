import { colors } from "@/theme";

export const MOOD_OPTIONS = [
  {
    id: "great" as const,
    label: "Great",
    accent: colors.sage,
  },
  {
    id: "good" as const,
    label: "Good",
    accent: colors.mistyBlue,
  },
  {
    id: "okay" as const,
    label: "Okay",
    accent: colors.dreamLavender,
  },
  {
    id: "overwhelmed" as const,
    label: "Overwhelmed",
    accent: colors.softTerracotta,
  },
  {
    id: "not_doing_well" as const,
    label: "Not doing well",
    accent: colors.deepCharcoalPlum,
  },
];

export type MoodId = (typeof MOOD_OPTIONS)[number]["id"];

export function moodLabel(id: string): string {
  return MOOD_OPTIONS.find((m) => m.id === id)?.label ?? id;
}
