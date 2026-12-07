import { Screen } from "@/components/ui";
import { useAchievements } from "@/features/achievements/hooks";
import { colors, fonts } from "@/theme";
import { Text, View } from "react-native";

export default function AchievementsScreen() {
  const { catalog, progress, unlockedCount } = useAchievements();
  const byId = new Map(
    (progress.data ?? []).map((row) => [row.achievement_id, row]),
  );

  return (
    <Screen scroll>
      <Text
        className="mb-5"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.85,
        }}
      >
        {unlockedCount} unlocked. Progress is encouraging — never guilt-based.
      </Text>

      {(catalog.data ?? []).map((item) => {
        const row = byId.get(item.id);
        const unlocked = Boolean(row?.unlocked_at);
        const current = row?.progress ?? 0;
        const ratio = Math.min(current / item.rule_target, 1);

        return (
          <View
            key={item.id}
            className="mb-3 rounded-3xl p-4"
            style={{
              backgroundColor: unlocked ? item.accent_color : colors.softSand,
              opacity: unlocked ? 1 : 0.9,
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
                {unlocked ? item.title : `Locked · ${item.title}`}
              </Text>
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodyMedium,
                  fontSize: 12,
                }}
              >
                {Math.min(current, item.rule_target)}/{item.rule_target}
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
              {item.description}
            </Text>
            <View
              className="mt-3 h-2 overflow-hidden rounded-full"
              style={{ backgroundColor: `${colors.warmIvory}99` }}
            >
              <View
                className="h-full rounded-full"
                style={{
                  width: `${Math.max(ratio * 100, unlocked ? 100 : 4)}%`,
                  backgroundColor: colors.dreamLavender,
                }}
              />
            </View>
            {unlocked ? (
              <Text
                className="mt-2"
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodyMedium,
                  fontSize: 12,
                }}
              >
                Unlocked · +{item.xp_reward} XP · +{item.coin_reward} coins
              </Text>
            ) : null}
          </View>
        );
      })}
    </Screen>
  );
}
