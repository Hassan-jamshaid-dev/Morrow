import { colors, motion, useReducedMotion } from "@/theme";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

type RewardBurstProps = {
  active: boolean;
  onDone?: () => void;
};

const SPECKS = [
  { x: -28, y: -36, color: colors.softTerracotta, delay: 0 },
  { x: 22, y: -42, color: colors.dreamLavender, delay: 40 },
  { x: -8, y: -52, color: colors.sage, delay: 80 },
  { x: 32, y: -18, color: colors.mistyBlue, delay: 60 },
  { x: -34, y: -12, color: colors.softTerracotta, delay: 100 },
];

function Speck({
  x,
  y,
  color,
  delay,
  active,
  reduced,
}: {
  x: number;
  y: number;
  color: string;
  delay: number;
  active: boolean;
  reduced: boolean;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!active || reduced) {
      progress.value = 0;
      return;
    }
    progress.value = 0;
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: motion.slow, easing: Easing.out(Easing.cubic) }),
    );
  }, [active, delay, progress, reduced]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [
      { translateX: x * progress.value },
      { translateY: y * progress.value },
      { scale: 0.6 + progress.value * 0.6 },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: 8,
          height: 8,
          borderRadius: 4,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

/** Subtle reward flecks — opacity/transform only. */
export function RewardBurst({ active, onDone }: RewardBurstProps) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => onDone?.(), reduced ? 0 : 520);
    return () => clearTimeout(t);
  }, [active, onDone, reduced]);

  if (reduced || !active) return null;

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        alignSelf: "center",
        top: "40%",
        zIndex: 20,
      }}
    >
      {SPECKS.map((speck, i) => (
        <Speck key={i} {...speck} active={active} reduced={reduced} />
      ))}
    </View>
  );
}
