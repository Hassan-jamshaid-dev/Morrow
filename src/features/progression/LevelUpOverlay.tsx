import { HomeHud } from "@/features/home/HomeHud";
import { SparkleField } from "@/features/world/SparkleField";
import { colors, fonts, radii, shadows, useReducedMotion } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { ProgressionEvent } from "./types";

/** Mockup plate keeps the world; ceremony UI is live/orchestrated on top. */
const levelBg = require("../../../assets/world/level-up-mockup.jpg");
const owlHero = require("../../../assets/world/owl-levelup.png");

type LevelUpOverlayProps = {
  event: ProgressionEvent;
  onDismiss: () => void;
};

type Stage = "pillar" | "leap" | "title" | "rewards" | "continue";

/**
 * Multi-stage level-up ceremony matching mockup 3:
 * pillar glow → owl leap → Level Up! + star → rewards → Continue.
 */
export function LevelUpOverlay({ event, onDismiss }: LevelUpOverlayProps) {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const level = event.level ?? (event.previousLevel ?? 1) + 1;

  const [stage, setStage] = useState<Stage>("pillar");

  const pillar = useSharedValue(reduced ? 1 : 0);
  const owlY = useSharedValue(reduced ? 0 : 48);
  const owlScale = useSharedValue(reduced ? 1 : 0.82);
  const owlSpin = useSharedValue(0);
  const starPulse = useSharedValue(reduced ? 1 : 0.9);
  const ring = useSharedValue(0);
  const groundGlow = useSharedValue(reduced ? 0.7 : 0);

  useEffect(() => {
    if (reduced) {
      const t = setTimeout(() => setStage("continue"), 0);
      return () => clearTimeout(t);
    }

    // Multi-stage cinematic — all setState via timers
    const t0 = setTimeout(() => {
      pillar.value = withTiming(1, {
        duration: 780,
        easing: Easing.out(Easing.cubic),
      });
      groundGlow.value = withTiming(1, { duration: 900 });
      setStage("pillar");
    }, 40);

    const t1 = setTimeout(() => {
      setStage("leap");
      owlY.value = withSpring(-22, { damping: 8, stiffness: 110 });
      owlScale.value = withSequence(
        withTiming(0.88, { duration: 110 }),
        withSpring(1.12, { damping: 7, stiffness: 150 }),
        withSpring(1, { damping: 10, stiffness: 140 }),
      );
      owlSpin.value = withSequence(
        withTiming(-8, { duration: 140 }),
        withTiming(8, { duration: 160 }),
        withSpring(0, { damping: 10, stiffness: 140 }),
      );
      ring.value = withRepeat(
        withTiming(1, { duration: 2600, easing: Easing.linear }),
        -1,
        false,
      );
    }, 560);

    const t2 = setTimeout(() => {
      setStage("title");
      starPulse.value = withRepeat(
        withSequence(
          withTiming(1.1, {
            duration: 720,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(0.94, {
            duration: 720,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        false,
      );
    }, 1050);

    const t3 = setTimeout(() => setStage("rewards"), 1650);
    const t4 = setTimeout(() => setStage("continue"), 2280);

    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [
    groundGlow,
    owlScale,
    owlSpin,
    owlY,
    pillar,
    reduced,
    ring,
    starPulse,
  ]);

  const pillarStyle = useAnimatedStyle(() => ({
    opacity: pillar.value * 0.85,
    transform: [{ scaleY: 0.7 + pillar.value * 0.35 }],
  }));

  const owlStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: owlY.value },
      { scale: owlScale.value },
      { rotate: `${owlSpin.value}deg` },
    ],
  }));

  const starStyle = useAnimatedStyle(() => ({
    transform: [{ scale: starPulse.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.35 + (1 - Math.abs(ring.value - 0.5) * 2) * 0.35,
    transform: [
      { rotate: `${ring.value * 360}deg` },
      { scale: 0.9 + ring.value * 0.15 },
    ],
  }));

  const groundStyle = useAnimatedStyle(() => ({
    opacity: groundGlow.value * 0.75,
    transform: [{ scaleX: 0.7 + groundGlow.value * 0.45 }],
  }));

  const showTitle =
    stage === "title" || stage === "rewards" || stage === "continue";
  const showRewards = stage === "rewards" || stage === "continue";
  const showContinue = stage === "continue";

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={{ flex: 1, backgroundColor: colors.nightDeep }}>
        <Image
          source={levelBg}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />

        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(10, 6, 28, 0.18)" },
          ]}
        />

        <SparkleField mode="ambient" count={18} seed={91} />
        <SparkleField
          mode="pillar"
          active={stage !== "pillar" || reduced}
          count={24}
          seed={level + 3}
        />
        <SparkleField
          mode="burst"
          active={showTitle}
          count={14}
          seed={level + 77}
        />

        {/* Light pillar */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              alignSelf: "center",
              top: winH * 0.14,
              width: winW * 0.46,
              height: winH * 0.55,
              borderRadius: winW,
              overflow: "hidden",
            },
            pillarStyle,
          ]}
        >
          <LinearGradient
            colors={[
              "rgba(255, 236, 180, 0)",
              "rgba(255, 220, 140, 0.35)",
              "rgba(255, 244, 210, 0.6)",
              "rgba(255, 220, 140, 0.28)",
              "rgba(255, 236, 180, 0)",
            ]}
            style={{ flex: 1 }}
          />
        </Animated.View>

        {/* Ground bloom under owl */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              alignSelf: "center",
              top: winH * 0.58,
              width: winW * 0.55,
              height: 56,
              borderRadius: 40,
              backgroundColor: "rgba(255, 230, 160, 0.55)",
            },
            groundStyle,
          ]}
        />

        <View
          pointerEvents="box-none"
          style={{
            flex: 1,
            paddingTop: insets.top + 8,
            paddingBottom: insets.bottom + 18,
            paddingHorizontal: 18,
          }}
        >
          <HomeHud />

          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              paddingBottom: 24,
            }}
          >
            {showTitle ? (
              <Animated.Text
                entering={
                  reduced
                    ? undefined
                    : ZoomIn.duration(520).springify().damping(12)
                }
                style={{
                  color: colors.goldSoft,
                  fontFamily: fonts.brand,
                  fontSize: 42,
                  textAlign: "center",
                  textShadowColor: colors.gold,
                  textShadowOffset: { width: 0, height: 0 },
                  textShadowRadius: 18,
                  marginBottom: 8,
                }}
              >
                Level Up!
              </Animated.Text>
            ) : null}

            {showTitle ? (
              <Animated.View style={[{ marginBottom: 6 }, starStyle]}>
                <View
                  style={{
                    width: 86,
                    height: 86,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Animated.View
                    style={[
                      {
                        position: "absolute",
                        width: 110,
                        height: 110,
                        borderRadius: 55,
                        borderWidth: 2,
                        borderColor: "rgba(232, 197, 106, 0.35)",
                      },
                      ringStyle,
                    ]}
                  />
                  <Ionicons
                    name="star"
                    size={86}
                    color={colors.gold}
                    style={{
                      textShadowColor: colors.goldSoft,
                      textShadowRadius: 16,
                    }}
                  />
                  <View
                    style={{
                      position: "absolute",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        color: colors.nightDeep,
                        fontFamily: fonts.bodySemibold,
                        fontSize: 11,
                      }}
                    >
                      Lv.
                    </Text>
                    <Text
                      style={{
                        color: colors.nightDeep,
                        fontFamily: fonts.heading,
                        fontSize: 20,
                        marginTop: -2,
                      }}
                    >
                      {level}
                    </Text>
                  </View>
                </View>
              </Animated.View>
            ) : (
              <View style={{ height: 20 }} />
            )}

            <Animated.View style={owlStyle}>
              <Image
                source={owlHero}
                style={{
                  width: Math.min(winW * 0.78, 320),
                  height: Math.min(winH * 0.34, 280),
                }}
                resizeMode="contain"
              />
            </Animated.View>

            {showRewards ? (
              <Animated.View
                entering={
                  reduced ? undefined : FadeInUp.duration(480).springify()
                }
                style={{
                  marginTop: 10,
                  width: "100%",
                  maxWidth: 360,
                  borderRadius: radii.xl,
                  paddingVertical: 16,
                  paddingHorizontal: 18,
                  backgroundColor: "rgba(16, 10, 32, 0.72)",
                  borderWidth: 1,
                  borderColor: "rgba(232, 197, 106, 0.28)",
                  ...shadows.lift,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  <Ionicons name="sparkles" size={14} color={colors.goldSoft} />
                  <Text
                    style={{
                      color: colors.goldSoft,
                      fontFamily: fonts.heading,
                      fontSize: 18,
                    }}
                  >
                    Rewards
                  </Text>
                  <Ionicons name="sparkles" size={14} color={colors.goldSoft} />
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-evenly",
                  }}
                >
                  <View style={{ alignItems: "center", gap: 6 }}>
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: colors.gold,
                        ...shadows.goldGlow,
                      }}
                    >
                      <Ionicons
                        name="paw"
                        size={20}
                        color={colors.nightDeep}
                      />
                    </View>
                    <Text
                      style={{
                        color: colors.goldSoft,
                        fontFamily: fonts.bodySemibold,
                        fontSize: 18,
                      }}
                    >
                      +{event.coinsAwarded || 0}
                    </Text>
                  </View>

                  <View style={{ alignItems: "center", gap: 6 }}>
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 14,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "rgba(196, 176, 232, 0.28)",
                        borderWidth: 1,
                        borderColor: colors.xpFill,
                      }}
                    >
                      <Ionicons name="diamond" size={20} color={colors.xpFill} />
                    </View>
                    <Text
                      style={{
                        color: colors.xpFill,
                        fontFamily: fonts.bodySemibold,
                        fontSize: 18,
                      }}
                    >
                      +{event.xpAwarded || 0} XP
                    </Text>
                  </View>
                </View>
              </Animated.View>
            ) : null}

            {showContinue ? (
              <Animated.View
                entering={
                  reduced
                    ? undefined
                    : FadeInDown.duration(420).delay(80).springify()
                }
                style={{ marginTop: 18, width: "100%", maxWidth: 360 }}
              >
                <Pressable
                  onPress={onDismiss}
                  accessibilityRole="button"
                  accessibilityLabel="Continue"
                >
                  <LinearGradient
                    colors={["#F3D0B0", colors.ctaPeach, "#D4926A"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      borderRadius: radii.pill,
                      paddingVertical: 16,
                      paddingHorizontal: 22,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      ...shadows.goldGlow,
                    }}
                  >
                    <Text
                      style={{
                        color: colors.nightDeep,
                        fontFamily: fonts.heading,
                        fontSize: 18,
                      }}
                    >
                      Continue
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.nightDeep}
                    />
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            ) : null}
          </View>
        </View>

      </View>
    </Modal>
  );
}
