import { WORLD_LAYOUT } from "@/features/home/worldLayout";
import { useCelebrationBus } from "@/features/progression/celebrationBus";
import { SparkleField } from "@/features/world/SparkleField";
import { colors, useReducedMotion } from "@/theme";
import { useCallback, useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const owlSprite = require("../../../assets/world/owl-home.png");

type LivingWorldOwlProps = {
  sceneWidth: number;
  sceneHeight: number;
};

/**
 * Painted-owl life layer: soft breathe/bob/tilt, shadow pulse, chirp ticks,
 * tap squash-stretch + sparkle burst — sits on the mockup composition frame.
 *
 * Idle motion uses one SV set; tap / celebrate uses a separate SV set so
 * React Compiler immutability rules stay happy with Reanimated.
 */
export function LivingWorldOwl({
  sceneWidth,
  sceneHeight,
}: LivingWorldOwlProps) {
  const reduced = useReducedMotion();
  const setOwlState = useCelebrationBus((s) => s.setOwlState);
  const busOwl = useCelebrationBus((s) => s.owlState);
  const [burstKey, setBurstKey] = useState(0);
  const [burstActive, setBurstActive] = useState(false);

  const bob = useSharedValue(0);
  const breathe = useSharedValue(1);
  const tilt = useSharedValue(0);
  const shadow = useSharedValue(0.35);
  const chirp = useSharedValue(0);
  const glow = useSharedValue(0.2);

  // Separate channel for tap / celebrate reactions
  const reactX = useSharedValue(1);
  const reactY = useSharedValue(1);
  const reactBob = useSharedValue(0);
  const reactTilt = useSharedValue(0);

  const frame = WORLD_LAYOUT.owlFrame;
  const left = frame.left * sceneWidth;
  const top = frame.top * sceneHeight;
  const width = frame.width * sceneWidth;
  const height = frame.height * sceneHeight;

  useEffect(() => {
    cancelAnimation(bob);
    cancelAnimation(breathe);
    cancelAnimation(tilt);
    cancelAnimation(shadow);
    cancelAnimation(chirp);
    cancelAnimation(glow);

    if (reduced) {
      bob.value = 0;
      breathe.value = 1;
      tilt.value = 0;
      shadow.value = 0.3;
      chirp.value = 0;
      glow.value = 0.18;
      return;
    }

    bob.value = withRepeat(
      withTiming(-5, {
        duration: 2100,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    breathe.value = withRepeat(
      withTiming(1.035, {
        duration: 2600,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    tilt.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 1600 }),
        withTiming(-4.5, {
          duration: 700,
          easing: Easing.inOut(Easing.quad),
        }),
        withTiming(3.2, { duration: 900 }),
        withTiming(0, { duration: 650 }),
        withDelay(1400, withTiming(0, { duration: 1 })),
        withTiming(5, { duration: 500 }),
        withTiming(-2.5, { duration: 700 }),
        withTiming(0, { duration: 500 }),
        withDelay(2200, withTiming(0, { duration: 1 })),
      ),
      -1,
      false,
    );
    shadow.value = withRepeat(
      withTiming(0.55, {
        duration: 2600,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    chirp.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 3200 }),
        withTiming(1, { duration: 180 }),
        withTiming(0, { duration: 420 }),
        withTiming(1, { duration: 160 }),
        withTiming(0, { duration: 500 }),
        withDelay(2600, withTiming(0, { duration: 1 })),
      ),
      -1,
      false,
    );
    glow.value = withRepeat(
      withTiming(0.42, {
        duration: 2400,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
  }, [bob, breathe, chirp, glow, reduced, shadow, tilt]);

  const playTapReaction = useCallback(
    (kind: "tap" | "celebrate" = "tap") => {
      cancelAnimation(reactX);
      cancelAnimation(reactY);
      cancelAnimation(reactBob);
      cancelAnimation(reactTilt);

      if (kind === "celebrate") {
        reactX.value = withSequence(
          withTiming(1.12, { duration: 140 }),
          withSpring(0.92, { damping: 6, stiffness: 180 }),
          withSpring(1.08, { damping: 8, stiffness: 160 }),
          withSpring(1, { damping: 10, stiffness: 140 }),
        );
        reactY.value = withSequence(
          withTiming(0.88, { duration: 120 }),
          withTiming(1.14, { duration: 160 }),
          withSpring(1, { damping: 9, stiffness: 150 }),
        );
        reactBob.value = withSequence(
          withTiming(-20, { duration: 180 }),
          withSpring(0, { damping: 8, stiffness: 140 }),
        );
        return;
      }

      reactX.value = withSequence(
        withTiming(1.18, { duration: 90, easing: Easing.out(Easing.quad) }),
        withTiming(0.86, { duration: 110 }),
        withSpring(1.1, { damping: 7, stiffness: 200 }),
        withSpring(0.96, { damping: 8, stiffness: 170 }),
        withSpring(1, { damping: 10, stiffness: 150 }),
      );
      reactY.value = withSequence(
        withTiming(0.82, { duration: 90 }),
        withTiming(1.18, { duration: 130 }),
        withSpring(1, { damping: 9, stiffness: 160 }),
      );
      reactBob.value = withSequence(
        withTiming(-16, { duration: 160, easing: Easing.out(Easing.cubic) }),
        withSpring(0, { damping: 8, stiffness: 140 }),
      );
      reactTilt.value = withSequence(
        withTiming(-10, { duration: 120 }),
        withTiming(10, { duration: 140 }),
        withTiming(-6, { duration: 120 }),
        withSpring(0, { damping: 10, stiffness: 120 }),
      );
    },
    [reactBob, reactTilt, reactX, reactY],
  );

  // Celebrate when progression bus says so — timers only (no sync setState / SV writes in effect)
  useEffect(() => {
    if (reduced) return;
    if (
      busOwl !== "celebrating" &&
      busOwl !== "excited" &&
      busOwl !== "happy"
    ) {
      return;
    }
    const t = setTimeout(() => {
      playTapReaction("celebrate");
      setBurstKey((k) => k + 1);
      setBurstActive(true);
    }, 0);
    return () => clearTimeout(t);
  }, [busOwl, playTapReaction, reduced]);

  const onTap = useCallback(() => {
    setOwlState("happy");
    setBurstKey((k) => k + 1);
    setBurstActive(true);
    if (!reduced) {
      playTapReaction("tap");
    }
    setTimeout(() => setOwlState("idle"), reduced ? 900 : 1400);
  }, [playTapReaction, reduced, setOwlState]);

  const owlStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bob.value + reactBob.value },
      { scaleX: reactX.value },
      { scaleY: reactY.value * breathe.value },
      { rotate: `${tilt.value + reactTilt.value}deg` },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: shadow.value * 0.55,
    transform: [
      { scaleX: 0.85 + (1.05 - breathe.value) * 2.2 },
      { scaleY: 1 },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  const chirpStyle = useAnimatedStyle(() => ({
    opacity: chirp.value,
    transform: [
      { translateY: -8 - chirp.value * 6 },
      { scale: 0.7 + chirp.value * 0.4 },
    ],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left,
        top,
        width,
        height: height + 24,
        zIndex: 4,
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            alignSelf: "center",
            bottom: 10,
            width: width * 0.55,
            height: 16,
            borderRadius: 20,
            backgroundColor: "rgba(10, 6, 24, 0.55)",
          },
          shadowStyle,
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            alignSelf: "center",
            top: height * 0.1,
            width: width * 0.7,
            height: height * 0.7,
            borderRadius: width,
            backgroundColor: colors.glowLavender,
          },
          glowStyle,
        ]}
      />

      <Pressable
        onPress={onTap}
        accessibilityRole="button"
        accessibilityLabel="Tap your owl companion"
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[{ width, height }, owlStyle]}>
          <Image
            source={owlSprite}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />
        </Animated.View>
      </Pressable>

      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            right: width * 0.08,
            top: height * 0.02,
            flexDirection: "row",
            gap: 3,
          },
          chirpStyle,
        ]}
      >
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{
              width: 2,
              height: 10 + i * 2,
              borderRadius: 2,
              backgroundColor: colors.goldSoft,
              transform: [{ rotate: `${-18 + i * 18}deg` }],
              opacity: 0.9 - i * 0.15,
            }}
          />
        ))}
      </Animated.View>

      <SparkleField
        key={burstKey}
        mode="burst"
        active={burstActive && burstKey > 0}
        count={16}
        seed={burstKey + 11}
      />
    </View>
  );
}
