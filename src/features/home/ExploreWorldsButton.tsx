import { PressableScale } from "@/components/ui";
import { colors, fonts, radii, shadows, useReducedMotion } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useEffect } from "react";

export function ExploreWorldsButton() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const float = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    float.value = withRepeat(
      withTiming(1, {
        duration: 2800,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
  }, [float, reduced]);

  const bob = useAnimatedStyle(() => ({
    transform: [{ translateY: float.value * -3 }],
  }));

  return (
    <Animated.View
      entering={FadeInRight.duration(560).delay(180).springify()}
      style={[{ alignSelf: "flex-end" }, bob]}
    >
      <PressableScale
        onPress={() => router.push("/world")}
        accessibilityRole="button"
        accessibilityLabel="Explore worlds"
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 14,
          paddingVertical: 10,
          borderRadius: radii.pill,
          backgroundColor: "rgba(18, 12, 36, 0.58)",
          borderWidth: 1,
          borderColor: "rgba(184, 166, 217, 0.32)",
          ...shadows.soft,
        }}
      >
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(232, 197, 106, 0.16)",
            borderWidth: 1,
            borderColor: "rgba(232, 197, 106, 0.35)",
          }}
        >
          <Ionicons name="compass" size={15} color={colors.goldSoft} />
        </View>
        <Text
          style={{
            color: colors.hudText,
            fontFamily: fonts.bodySemibold,
            fontSize: 13,
          }}
        >
          Explore Worlds
        </Text>
        <Ionicons name="chevron-forward" size={14} color={colors.hudMuted} />
      </PressableScale>
    </Animated.View>
  );
}
