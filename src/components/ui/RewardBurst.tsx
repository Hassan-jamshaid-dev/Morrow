import { colors, useReducedMotion } from "@/theme";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

type RewardBurstProps = {
  active: boolean;
  onDone?: () => void;
};

const SPECKS = [
  { x: -36, y: -48, size: 10, color: colors.goldSoft, delay: 0, rot: 12 },
  { x: 28, y: -56, size: 8, color: colors.starGlow, delay: 40, rot: -20 },
  { x: -12, y: -68, size: 12, color: colors.gold, delay: 70, rot: 35 },
  { x: 42, y: -24, size: 7, color: colors.xpFill, delay: 55, rot: 8 },
  { x: -48, y: -18, size: 9, color: colors.ctaPeach, delay: 90, rot: -15 },
  { x: 8, y: -40, size: 6, color: "#FFFFFF", delay: 30, rot: 50 },
  { x: -22, y: -28, size: 8, color: colors.goldSoft, delay: 110, rot: -40 },
  { x: 34, y: -44, size: 11, color: colors.gold, delay: 20, rot: 18 },
];

function Speck({
  x,
  y,
  size,
  color,
  delay,
  rot,
  active,
  reduced,
}: {
  x: number;
  y: number;
  size: number;
  color: string;
  delay: number;
  rot: number;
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
      withSequence(
        withTiming(1, {
          duration: 720,
          easing: Easing.out(Easing.cubic),
        }),
      ),
    );
  }, [active, delay, progress, reduced]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: Math.max(0, 1 - p * 1.05),
      transform: [
        { translateX: x * p },
        { translateY: y * p - p * p * 18 },
        { scale: 0.45 + (1 - p) * 0.9 },
        { rotate: `${rot + p * 55}deg` },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
        },
        style,
      ]}
    >
      <View
        style={{
          position: "absolute",
          left: size * 0.42,
          top: 0,
          width: size * 0.16,
          height: size,
          borderRadius: size,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: size * 0.42,
          left: 0,
          width: size,
          height: size * 0.16,
          borderRadius: size,
          backgroundColor: color,
        }}
      />
    </Animated.View>
  );
}

/** Layered star burst for reward moments. */
export function RewardBurst({ active, onDone }: RewardBurstProps) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => onDone?.(), reduced ? 0 : 780);
    return () => clearTimeout(t);
  }, [active, onDone, reduced]);

  if (reduced || !active) return null;

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        alignSelf: "center",
        top: "38%",
        zIndex: 20,
      }}
    >
      {SPECKS.map((speck, i) => (
        <Speck key={i} {...speck} active={active} reduced={reduced} />
      ))}
    </View>
  );
}
