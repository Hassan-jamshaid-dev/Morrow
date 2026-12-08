import { PressableScale } from "@/components/ui";
import { SpringXpBar } from "@/features/home/SpringXpBar";
import { useGoalCompletions, useGoals } from "@/features/goals/hooks";
import { colors, fonts, radii, shadows, useReducedMotion } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useMemo } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

export function DailyGoalPill() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const { data: goals = [] } = useGoals();
  const { data: completions = [] } = useGoalCompletions();
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    pulse.value = withRepeat(
      withTiming(1, {
        duration: 2400,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
  }, [pulse, reduced]);

  const ctaGlow = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.04 }],
    shadowOpacity: 0.35 + pulse.value * 0.25,
  }));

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
      ? "Daily Goal"
      : completed >= total
        ? "Daily goals complete"
        : "Daily Goal";

  const subtitle =
    total === 0
      ? "Set a gentle intention for today"
      : completed >= total
        ? "Nice work — soft progress counts"
        : `Complete ${total} task${total === 1 ? "" : "s"} today`;

  return (
    <Animated.View entering={FadeInUp.duration(560).delay(260).springify()}>
      <PressableScale
        onPress={() => router.push(total === 0 ? "/goals/new" : "/goals")}
        accessibilityLabel={title}
        scaleTo={0.985}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          borderRadius: radii.xl,
          paddingHorizontal: 14,
          paddingVertical: 13,
          backgroundColor: "rgba(16, 10, 32, 0.62)",
          borderWidth: 1,
          borderColor: "rgba(184, 166, 217, 0.28)",
          ...shadows.lift,
        }}
      >
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(224, 168, 92, 0.2)",
            borderWidth: 1,
            borderColor: "rgba(224, 168, 92, 0.45)",
          }}
        >
          <Ionicons name="calendar" size={18} color={colors.coinAmber} />
          <View style={{ position: "absolute", right: 6, top: 6 }}>
            <Ionicons name="star" size={9} color={colors.goldSoft} />
          </View>
        </View>

        <View style={{ flex: 1 }}>
          <View
            style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
          >
            <Ionicons name="sparkles" size={12} color={colors.goldSoft} />
            <Text
              style={{
                color: colors.goldSoft,
                fontFamily: fonts.bodySemibold,
                fontSize: 14,
              }}
            >
              {title}
            </Text>
          </View>
          <View
            style={{
              marginTop: 3,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <Text
              style={{
                flex: 1,
                color: colors.hudMuted,
                fontFamily: fonts.body,
                fontSize: 12.5,
              }}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
            {total > 0 ? (
              <Text
                style={{
                  color: colors.hudText,
                  fontFamily: fonts.bodySemibold,
                  fontSize: 12,
                }}
              >
                {completed} / {total}
              </Text>
            ) : null}
          </View>
          {total > 0 ? (
            <View style={{ marginTop: 7 }}>
              <SpringXpBar
                progress={ratio}
                height={6}
                colors={["#E0A85C", "#F0C4A0", "#E8C56A"]}
              />
            </View>
          ) : (
            <View style={{ marginTop: 7 }}>
              <View
                style={{
                  height: 6,
                  borderRadius: radii.pill,
                  backgroundColor: colors.xpTrack,
                }}
              />
            </View>
          )}
        </View>

        <Animated.View style={ctaGlow}>
          <LinearGradient
            colors={["#F0C4A0", colors.ctaPeach, "#D4926A"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 38,
              height: 38,
              borderRadius: 19,
              alignItems: "center",
              justifyContent: "center",
              ...shadows.goldGlow,
            }}
          >
            <Ionicons
              name="arrow-forward"
              size={18}
              color={colors.nightDeep}
            />
          </LinearGradient>
        </Animated.View>
      </PressableScale>
    </Animated.View>
  );
}
