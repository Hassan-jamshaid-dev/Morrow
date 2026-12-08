import { PressableScale } from "@/components/ui";
import { useAchievements } from "@/features/achievements/hooks";
import { CountUpText } from "@/features/home/CountUpText";
import { HexLevelBadge } from "@/features/home/HexLevelBadge";
import { SpringXpBar } from "@/features/home/SpringXpBar";
import { levelProgress } from "@/features/progress/levels";
import { usePlayerProgress } from "@/features/progress/hooks";
import { colors, fonts, radii, shadows } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

export function HomeHud() {
  const router = useRouter();
  const { data: progress } = usePlayerProgress();
  const { unlockedCount } = useAchievements();

  const level = progress?.level ?? 1;
  const totalXp = progress?.total_xp ?? 0;
  const coins = progress?.coins ?? 0;
  const bar = levelProgress(totalXp, level);

  return (
    <Animated.View
      entering={FadeInDown.duration(520).springify().damping(16)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
      }}
    >
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
        }}
      >
        <HexLevelBadge level={level} size={54} />

        <View style={{ flex: 1, paddingTop: 2 }}>
          <Text
            style={{
              color: colors.hudMuted,
              fontFamily: fonts.bodyMedium,
              fontSize: 11,
              marginBottom: 4,
              textShadowColor: "rgba(0,0,0,0.45)",
              textShadowOffset: { width: 0, height: 1 },
              textShadowRadius: 3,
            }}
          >
            {bar.intoLevel} / {bar.needed} XP
          </Text>
          <SpringXpBar progress={bar.ratio} height={12} />
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 7,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: radii.pill,
            backgroundColor: "rgba(20, 14, 40, 0.55)",
            borderWidth: 1.5,
            borderColor: "rgba(232, 197, 106, 0.55)",
            ...shadows.goldGlow,
          }}
        >
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 11,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: colors.gold,
              borderWidth: 1,
              borderColor: colors.goldSoft,
            }}
          >
            <Ionicons name="paw" size={12} color={colors.nightDeep} />
          </View>
          <CountUpText
            value={coins}
            style={{
              color: colors.goldSoft,
              fontFamily: fonts.bodySemibold,
              fontSize: 15,
              minWidth: 28,
            }}
          />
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
            backgroundColor: "rgba(20, 14, 40, 0.55)",
            borderWidth: 1,
            borderColor: "rgba(232, 197, 106, 0.35)",
          }}
        >
          <Ionicons name="trophy" size={18} color={colors.gold} />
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
    </Animated.View>
  );
}
