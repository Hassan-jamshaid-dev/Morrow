import { colors, motion, useReducedMotion } from "@/theme";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

function Drift({
  delay,
  top,
  size,
  color,
  travel,
}: {
  delay: number;
  top: number;
  size: number;
  color: string;
  travel: number;
}) {
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    if (reduced) {
      opacity.value = 0.25;
      return;
    }
    x.value = withRepeat(
      withTiming(travel, {
        duration: 14000 + delay,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    opacity.value = withRepeat(
      withTiming(0.55, { duration: 5000 + delay }),
      -1,
      true,
    );
  }, [delay, opacity, reduced, travel, x]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          top,
          left: 12,
          width: size,
          height: size * 0.42,
          borderRadius: size,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

/** Soft drifting clouds — transform/opacity only, pointerEvents none. */
export function AmbientSky() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        height: 120,
        overflow: "hidden",
      }}
    >
      <Drift
        delay={0}
        top={12}
        size={70}
        color={`${colors.mistyBlue}55`}
        travel={28}
      />
      <Drift
        delay={800}
        top={40}
        size={54}
        color={`${colors.dreamLavender}44`}
        travel={-22}
      />
      <Drift
        delay={motion.base}
        top={68}
        size={62}
        color={`${colors.softSand}99`}
        travel={18}
      />
    </View>
  );
}
