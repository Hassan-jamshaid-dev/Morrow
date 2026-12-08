import { colors, radii, useReducedMotion } from "@/theme";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

type SpringXpBarProps = {
  progress: number;
  height?: number;
  colors?: [string, string, string];
};

export function SpringXpBar({
  progress,
  height = 11,
  colors: gradient = ["#9B7FD4", colors.xpFill, "#E2D4FF"],
}: SpringXpBarProps) {
  const reduced = useReducedMotion();
  const fill = useSharedValue(Math.min(1, Math.max(0, progress)));
  const shimmer = useSharedValue(0);
  const pulse = useSharedValue(1);

  useEffect(() => {
    const next = Math.min(1, Math.max(0, progress));
    if (reduced) {
      fill.value = next;
      return;
    }
    fill.value = withSpring(next, {
      damping: 16,
      stiffness: 90,
      mass: 0.9,
    });
    pulse.value = withSequence(
      withTiming(1.06, { duration: 160 }),
      withTiming(1, { duration: 220 }),
    );
    shimmer.value = 0;
    shimmer.value = withDelay(
      80,
      withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }),
    );
  }, [fill, progress, pulse, reduced, shimmer]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(fill.value * 100, 3)}%`,
    transform: [{ scaleY: pulse.value }],
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - shimmer.value),
    transform: [{ translateX: shimmer.value * 120 }],
  }));

  return (
    <View
      style={{
        height,
        borderRadius: radii.pill,
        backgroundColor: colors.xpTrack,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.08)",
      }}
      accessibilityRole="progressbar"
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(Math.min(1, Math.max(0, progress)) * 100),
      }}
    >
      <Animated.View
        style={[
          {
            height: "100%",
            borderRadius: radii.pill,
            overflow: "hidden",
          },
          fillStyle,
        ]}
      >
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{ flex: 1 }}
        />
        {!reduced ? (
          <Animated.View
            style={[
              {
                position: "absolute",
                top: 0,
                bottom: 0,
                width: 28,
                backgroundColor: "rgba(255,255,255,0.35)",
              },
              shimmerStyle,
            ]}
          />
        ) : null}
      </Animated.View>
    </View>
  );
}
