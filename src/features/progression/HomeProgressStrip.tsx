import { ProgressBar, SoftCard } from "@/components/ui";
import { useAchievements } from "@/features/achievements/hooks";
import { useGoalCalendar, useGoals } from "@/features/goals/hooks";
import { levelProgress } from "@/features/progress/levels";
import { usePlayerProgress } from "@/features/progress/hooks";
import { nextUnlockHint } from "@/features/progression/nextUnlock";
import {
  useWorldCatalog,
  useWorldProgress,
} from "@/features/world/hooks";
import { colors, fonts } from "@/theme";
import { useMemo } from "react";
import { Text, View } from "react-native";

export function HomeProgressStrip() {
  const { data: progress } = usePlayerProgress();
  const { data: goals = [] } = useGoals();
  const { unlockedCount } = useAchievements();
  const { worlds, locations } = useWorldCatalog();
  const { worldUnlocks, locationUnlocks } = useWorldProgress();

  const now = new Date();
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
  )
    .toISOString()
    .slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  const { data: calendar = [] } = useGoalCalendar(monthStart);

  const level = progress?.level ?? 1;
  const totalXp = progress?.total_xp ?? 0;
  const coins = progress?.coins ?? 0;
  const bar = levelProgress(totalXp, level);

  const todayStatus =
    calendar.find((row) => row.day === today || row.day.startsWith(today))
      ?.status ?? "neutral";

  const dailyGoals = goals.filter((g) => g.cadence === "daily");

  const unlock = useMemo(() => {
    const unlockedWorlds = new Set(
      worldUnlocks.data?.map((r) => r.world_id) ?? [],
    );
    const unlockedLocs = new Set(
      locationUnlocks.data?.map((r) => r.location_id) ?? [],
    );
    return nextUnlockHint(
      level,
      worlds.data ?? [],
      locations.data ?? [],
      unlockedWorlds,
      unlockedLocs,
    );
  }, [level, locationUnlocks.data, locations.data, worldUnlocks.data, worlds.data]);

  const dayLabel =
    todayStatus === "green"
      ? "All daily goals complete"
      : todayStatus === "yellow"
        ? "Some daily goals in progress"
        : dailyGoals.length === 0
          ? "No daily goals yet"
          : "Daily goals waiting — no rush";

  return (
    <SoftCard style={{ marginBottom: 20 }} elevated>
      <View className="mb-2 flex-row items-center justify-between">
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.bodySemibold,
            fontSize: 16,
          }}
        >
          Level {level}
        </Text>
        <Text
          style={{
            color: colors.softTerracotta,
            fontFamily: fonts.bodySemibold,
            fontSize: 15,
          }}
        >
          {coins} coins
        </Text>
      </View>
      <ProgressBar progress={bar.ratio} />
      <Text
        style={{
          marginTop: 8,
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 12,
          opacity: 0.8,
        }}
      >
        {bar.intoLevel} / {bar.needed} XP · {totalXp} total · {unlockedCount}{" "}
        achievements
      </Text>

      <View
        style={{
          marginTop: 12,
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: `${colors.deepCharcoalPlum}14`,
        }}
      >
        <Text
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodySemibold,
            fontSize: 11,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          Today
        </Text>
        <Text
          style={{
            marginTop: 4,
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.bodyMedium,
            fontSize: 14,
          }}
        >
          {dayLabel}
        </Text>
        {unlock ? (
          <Text
            style={{
              marginTop: 8,
              color: colors.mistyBlue,
              fontFamily: fonts.body,
              fontSize: 13,
              lineHeight: 18,
            }}
          >
            Next on the map: {unlock.name} at level {unlock.unlockLevel}
            {unlock.levelsAway > 0 ? ` (${unlock.levelsAway} to go)` : ""}
          </Text>
        ) : (
          <Text
            style={{
              marginTop: 8,
              color: colors.sage,
              fontFamily: fonts.body,
              fontSize: 13,
            }}
          >
            You’ve opened every place your level allows — explore via compass.
          </Text>
        )}
      </View>
    </SoftCard>
  );
}
