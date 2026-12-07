import { Chip, Screen } from "@/components/ui";
import { useChallenges } from "@/features/challenges/hooks";
import { colors, fonts } from "@/theme";
import { useState } from "react";
import { Text, View } from "react-native";

type Filter = "all" | "daily" | "weekly" | "long_term";

export default function ChallengesScreen() {
  const { rows } = useChallenges();
  const [filter, setFilter] = useState<Filter>("all");

  const visible =
    filter === "all"
      ? rows
      : rows.filter((row) => row.challenge.cadence === filter);

  return (
    <Screen scroll>
      <Text
        className="mb-4"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.85,
        }}
      >
        Soft goals from real habits and focus. No perfect streaks. Rewards pay
        once per period via the ledger.
      </Text>

      <View className="mb-4 flex-row flex-wrap">
        {(
          [
            ["all", "All"],
            ["daily", "Daily"],
            ["weekly", "Weekly"],
            ["long_term", "Long-term"],
          ] as const
        ).map(([key, label]) => (
          <Chip
            key={key}
            label={label}
            selected={filter === key}
            onPress={() => setFilter(key)}
          />
        ))}
      </View>

      {visible.map(({ challenge, progress, completedAt }) => {
        const ratio = Math.min(progress / challenge.target_count, 1);
        const done = Boolean(completedAt);
        return (
          <View
            key={`${challenge.id}-${completedAt ?? "open"}`}
            className="mb-3 rounded-3xl p-4"
            style={{
              backgroundColor: done ? challenge.accent_color : colors.softSand,
            }}
          >
            <View className="flex-row items-center justify-between">
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodySemibold,
                  fontSize: 16,
                }}
              >
                {challenge.title}
              </Text>
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodyMedium,
                  fontSize: 12,
                  textTransform: "capitalize",
                }}
              >
                {challenge.cadence.replace("_", " ")}
              </Text>
            </View>
            <Text
              className="mt-2"
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.body,
                fontSize: 13,
                lineHeight: 19,
                opacity: 0.85,
              }}
            >
              {challenge.description}
            </Text>
            <View
              className="mt-3 h-2 overflow-hidden rounded-full"
              style={{ backgroundColor: `${colors.warmIvory}99` }}
            >
              <View
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(ratio * 100, 4)}%`,
                  backgroundColor: colors.mistyBlue,
                }}
              />
            </View>
            <Text
              className="mt-2"
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.bodyMedium,
                fontSize: 12,
              }}
            >
              {Math.min(progress, challenge.target_count)}/
              {challenge.target_count}
              {done
                ? ` · Done · +${challenge.xp_reward} XP · +${challenge.coin_reward} coins`
                : ""}
            </Text>
          </View>
        );
      })}
    </Screen>
  );
}
