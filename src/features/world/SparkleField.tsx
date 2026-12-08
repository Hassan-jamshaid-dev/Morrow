import { colors, useReducedMotion } from "@/theme";
import { memo, useEffect, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

type SparkleFieldProps = {
  count?: number;
  /** 'ambient' = soft sky twinkles; 'burst' = celebrate once */
  mode?: "ambient" | "burst" | "pillar";
  active?: boolean;
  seed?: number;
  style?: object;
};

type SpeckConfig = {
  left: number;
  top: number;
  size: number;
  delay: number;
  duration: number;
  driftX: number;
  driftY: number;
  color: string;
  rotate: number;
};

function mulberry32(a: number) {
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Sparkle({
  config,
  mode,
  active,
  reduced,
}: {
  config: SpeckConfig;
  mode: "ambient" | "burst" | "pillar";
  active: boolean;
  reduced: boolean;
}) {
  const progress = useSharedValue(0);
  const twinkle = useSharedValue(0.15);

  useEffect(() => {
    cancelAnimation(progress);
    cancelAnimation(twinkle);
    if (reduced || !active) {
      progress.value = 0;
      twinkle.value = mode === "ambient" ? 0.25 : 0;
      return;
    }

    if (mode === "ambient") {
      twinkle.value = withDelay(
        config.delay,
        withRepeat(
          withSequence(
            withTiming(1, {
              duration: config.duration * 0.45,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(0.12, {
              duration: config.duration * 0.55,
              easing: Easing.inOut(Easing.sin),
            }),
          ),
          -1,
          false,
        ),
      );
      progress.value = withRepeat(
        withTiming(1, {
          duration: config.duration * 2.4,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      );
      return;
    }

    progress.value = 0;
    progress.value = withDelay(
      config.delay,
      withTiming(1, {
        duration: mode === "pillar" ? 1600 : 900,
        easing: Easing.out(Easing.cubic),
      }),
    );
    twinkle.value = withDelay(
      config.delay,
      withSequence(
        withTiming(1, { duration: 180 }),
        withTiming(0, { duration: mode === "pillar" ? 1200 : 700 }),
      ),
    );
  }, [active, config, mode, progress, reduced, twinkle]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const opacity =
      mode === "ambient"
        ? twinkle.value * 0.95
        : Math.max(0, twinkle.value * (1 - p * 0.35));
    return {
      opacity,
      transform: [
        {
          translateX:
            mode === "ambient"
              ? config.driftX * Math.sin(p * Math.PI * 2)
              : config.driftX * p,
        },
        {
          translateY:
            mode === "ambient"
              ? config.driftY * Math.cos(p * Math.PI * 2)
              : config.driftY * p - (mode === "pillar" ? p * 48 : p * 20),
        },
        {
          scale:
            mode === "ambient"
              ? 0.55 + twinkle.value * 0.7
              : 0.4 + (1 - p) * 1.1,
        },
        { rotate: `${config.rotate + p * 40}deg` },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: `${config.left * 100}%`,
          top: `${config.top * 100}%`,
          width: config.size,
          height: config.size,
        },
        style,
      ]}
    >
      <View
        style={{
          position: "absolute",
          left: config.size * 0.42,
          top: 0,
          width: config.size * 0.16,
          height: config.size,
          borderRadius: config.size,
          backgroundColor: config.color,
        }}
      />
      <View
        style={{
          position: "absolute",
          top: config.size * 0.42,
          left: 0,
          width: config.size,
          height: config.size * 0.16,
          borderRadius: config.size,
          backgroundColor: config.color,
        }}
      />
    </Animated.View>
  );
}

function SparkleFieldInner({
  count = 18,
  mode = "ambient",
  active = true,
  seed = 7,
  style,
}: SparkleFieldProps) {
  const reduced = useReducedMotion();
  const specs = useMemo(() => {
    const rand = mulberry32(seed * 9973 + count * 13);
    const palette = [
      colors.starGlow,
      colors.goldSoft,
      colors.gold,
      "#FFFFFF",
      colors.xpFill,
    ];
    return Array.from({ length: count }, (_, i) => {
      const isPillar = mode === "pillar";
      return {
        left: isPillar ? 0.35 + rand() * 0.3 : rand() * 0.92,
        top: isPillar ? 0.18 + rand() * 0.5 : rand() * 0.55,
        size: 5 + rand() * (mode === "burst" ? 10 : 7),
        delay: Math.floor(rand() * (mode === "ambient" ? 2400 : 420)),
        duration: 1400 + rand() * 2200,
        driftX: (rand() - 0.5) * (mode === "burst" ? 90 : 18),
        driftY: (rand() - 0.5) * (mode === "burst" ? 70 : 14),
        color: palette[i % palette.length]!,
        rotate: rand() * 50,
      } satisfies SpeckConfig;
    });
  }, [count, mode, seed]);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {specs.map((config, index) => (
        <Sparkle
          key={`${mode}-${seed}-${index}`}
          config={config}
          mode={mode}
          active={active}
          reduced={reduced}
        />
      ))}
    </View>
  );
}

export const SparkleField = memo(SparkleFieldInner);
