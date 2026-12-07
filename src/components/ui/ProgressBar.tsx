import { colors, motion, radii, useReducedMotion } from "@/theme";
import { useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

type ProgressBarProps = {
  /** 0–1 */
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

export function ProgressBar({
  progress,
  color = colors.dreamLavender,
  trackColor = colors.softSand,
  height = 10,
  style,
}: ProgressBarProps) {
  const reduced = useReducedMotion();
  const width = useSharedValue(Math.min(1, Math.max(0, progress)));

  useEffect(() => {
    const next = Math.min(1, Math.max(0, progress));
    width.value = reduced
      ? next
      : withTiming(next, { duration: motion.slow });
  }, [progress, reduced, width]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(width.value * 100, 2)}%`,
  }));

  return (
    <View
      style={[
        {
          height,
          borderRadius: radii.pill,
          backgroundColor: trackColor,
          overflow: "hidden",
        },
        style,
      ]}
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
            backgroundColor: color,
          },
          fillStyle,
        ]}
      />
    </View>
  );
}
