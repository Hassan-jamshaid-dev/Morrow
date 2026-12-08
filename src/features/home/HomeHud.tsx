import { ProgressBar, PressableScale } from "@/components/ui";
import { levelProgress } from "@/features/progress/levels";
import { usePlayerProgress } from "@/features/progress/hooks";
import { useAchievements } from "@/features/achievements/hooks";
import { colors, fonts, radii, shadows } from "@/theme";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

export function HomeHud() {
  const router = useRouter();
  const { data: progress } = usePlayerProgress();
  const { unlockedCount } = useAchievements();

  const level = progress?.level ?? 1;
  const totalXp = progress?.total_xp ?? 0;
  const coins = progress?.coins ?? 0;
  const bar = levelProgress(totalXp, level);

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
      }}
    >
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.nightPanelSolid,
            borderWidth: 2,
            borderColor: colors.gold,
            ...shadows.goldGlow,
          }}
        >
          <Text
            style={{
              color: colors.goldSoft,
              fontFamily: fonts.bodySemibold,
              fontSize: 11,
              letterSpacing: 0.4,
            }}
          >
            Lv.
          </Text>
          <Text
            style={{
              color: colors.hudText,
              fontFamily: fonts.heading,
              fontSize: 16,
              marginTop: -2,
            }}
          >
            {level}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <ProgressBar
            progress={bar.ratio}
            color={colors.xpFill}
            trackColor={colors.xpTrack}
            height={12}
          />
          <Text
            style={{
              marginTop: 4,
              color: colors.hudMuted,
              fontFamily: fonts.bodyMedium,
              fontSize: 11,
            }}
          >
            {bar.intoLevel} / {bar.needed} XP
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: radii.pill,
            backgroundColor: colors.nightGlass,
            borderWidth: 1,
            borderColor: colors.nightBorder,
          }}
        >
          <Text style={{ fontSize: 14 }}>🪙</Text>
          <Text
            style={{
              color: colors.goldSoft,
              fontFamily: fonts.bodySemibold,
              fontSize: 14,
            }}
          >
            {coins}
          </Text>
        </View>

        <PressableScale
          onPress={() => router.push("/achievements")}
          accessibilityLabel="Achievements"
          style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.nightGlass,
            borderWidth: 1,
            borderColor: colors.nightBorder,
          }}
        >
          <Text style={{ fontSize: 16 }}>🏆</Text>
          {unlockedCount > 0 ? (
            <View
              style={{
                position: "absolute",
                top: -4,
                right: -4,
                minWidth: 16,
                height: 16,
                borderRadius: 8,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 3,
                backgroundColor: colors.gold,
              }}
            >
              <Text
                style={{
                  color: colors.nightDeep,
                  fontFamily: fonts.bodySemibold,
                  fontSize: 9,
                }}
              >
                {unlockedCount > 9 ? "9+" : unlockedCount}
              </Text>
            </View>
          ) : null}
        </PressableScale>
      </View>
    </View>
  );
}
