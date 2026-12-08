import { PressableScale, ProgressBar } from "@/components/ui";
import { useGoalCompletions, useGoals } from "@/features/goals/hooks";
import { colors, fonts, radii, shadows } from "@/theme";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Text, View } from "react-native";

export function DailyGoalPill() {
  const router = useRouter();
  const { data: goals = [] } = useGoals();
  const { data: completions = [] } = useGoalCompletions();

  const today = new Date().toISOString().slice(0, 10);

  const daily = useMemo(
    () => goals.filter((goal) => goal.cadence === "daily" && !goal.archived),
    [goals],
  );

  const completed = useMemo(() => {
    const done = new Set(
      completions
        .filter(
          (row) =>
            row.completed &&
            (row.period_key === today || row.period_key.startsWith(today)),
        )
        .map((row) => row.goal_id),
    );
    return daily.filter((goal) => done.has(goal.id)).length;
  }, [completions, daily, today]);

  const total = daily.length;
  const ratio = total === 0 ? 0 : completed / total;

  const title =
    total === 0
      ? "Set a daily goal"
      : completed >= total
        ? "Daily goals complete"
        : "Daily Goal";

  const subtitle =
    total === 0
      ? "One gentle intention for today"
      : completed >= total
        ? "Nice work — soft progress counts"
        : `Complete ${total} goal${total === 1 ? "" : "s"} today`;

  return (
    <PressableScale
      onPress={() => router.push(total === 0 ? "/goals/new" : "/goals")}
      accessibilityLabel={title}
      scaleTo={0.98}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        borderRadius: radii.xl,
        paddingHorizontal: 14,
        paddingVertical: 14,
        backgroundColor: colors.nightGlass,
        borderWidth: 1,
        borderColor: colors.nightBorder,
        ...shadows.lift,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 14,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(232, 197, 106, 0.18)",
        }}
      >
        <Text style={{ fontSize: 18 }}>✨</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: colors.hudText,
            fontFamily: fonts.bodySemibold,
            fontSize: 15,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            marginTop: 2,
            color: colors.hudMuted,
            fontFamily: fonts.body,
            fontSize: 13,
          }}
        >
          {subtitle}
        </Text>
        {total > 0 ? (
          <View style={{ marginTop: 8 }}>
            <ProgressBar
              progress={ratio}
              color={colors.coinAmber}
              trackColor={colors.xpTrack}
              height={6}
            />
            <Text
              style={{
                marginTop: 4,
                color: colors.hudMuted,
                fontFamily: fonts.bodyMedium,
                fontSize: 11,
              }}
            >
              {completed} / {total}
            </Text>
          </View>
        ) : null}
      </View>

      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.ctaPeach,
        }}
      >
        <Text
          style={{
            color: colors.nightDeep,
            fontFamily: fonts.bodySemibold,
            fontSize: 16,
          }}
        >
          ›
        </Text>
      </View>
    </PressableScale>
  );
}
