import { PressableScale } from "@/components/ui";
import { SparkleField } from "@/features/world/SparkleField";
import { colors, fonts, radii, shadows, useReducedMotion } from "@/theme";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { useEffect } from "react";
import {
  ActivityIndicator,
  ImageBackground,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { ONBOARDING_STEP_COUNT } from "../store";

const worldBg = require("../../../../assets/world/home-night-plate.jpg");

type OnboardingShellProps = {
  step: number;
  title: string;
  subtitle?: string;
  children: ReactNode;
  onNext: () => void;
  onBack?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
  loading?: boolean;
  hero?: ReactNode;
};

export function OnboardingShell({
  step,
  title,
  subtitle,
  children,
  onNext,
  onBack,
  nextLabel = "Continue",
  nextDisabled = false,
  loading = false,
  hero,
}: OnboardingShellProps) {
  const reduced = useReducedMotion();
  const progress = useSharedValue((step + 1) / ONBOARDING_STEP_COUNT);

  useEffect(() => {
    progress.value = withTiming((step + 1) / ONBOARDING_STEP_COUNT, {
      duration: reduced ? 0 : 420,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, reduced, step]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(progress.value * 100, 8)}%`,
  }));

  return (
    <ImageBackground source={worldBg} style={{ flex: 1 }} resizeMode="cover">
      <View style={{ flex: 1, backgroundColor: "rgba(12, 8, 28, 0.52)" }}>
        <SparkleField mode="ambient" count={14} seed={step + 17} />
        <SafeAreaView
          style={{ flex: 1 }}
          edges={["top", "left", "right", "bottom"]}
        >
          <View
            style={{
              flex: 1,
              paddingHorizontal: 24,
              paddingTop: 12,
              paddingBottom: 16,
            }}
          >
            <View
              style={{
                height: 7,
                borderRadius: radii.pill,
                backgroundColor: colors.xpTrack,
                overflow: "hidden",
                marginBottom: 28,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.08)",
              }}
            >
              <Animated.View style={[{ height: "100%" }, fillStyle]}>
                <LinearGradient
                  colors={[colors.gold, colors.goldSoft, colors.ctaPeach]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={{ flex: 1, borderRadius: radii.pill }}
                />
              </Animated.View>
            </View>

            {hero ? (
              <Animated.View
                entering={reduced ? undefined : FadeIn.duration(520)}
                style={{ alignItems: "center", marginBottom: 16 }}
              >
                {hero}
              </Animated.View>
            ) : null}

            <Animated.View
              key={`copy-${step}`}
              entering={
                reduced
                  ? undefined
                  : FadeInDown.duration(460).delay(40).springify().damping(16)
              }
            >
              <Text
                style={{
                  color: colors.hudText,
                  fontFamily: fonts.brand,
                  fontSize: 30,
                  lineHeight: 36,
                  marginBottom: 8,
                  textAlign: hero ? "center" : "left",
                  textShadowColor: "rgba(0,0,0,0.35)",
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 6,
                }}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={{
                    color: colors.hudMuted,
                    fontFamily: fonts.body,
                    fontSize: 16,
                    lineHeight: 24,
                    marginBottom: 22,
                    textAlign: hero ? "center" : "left",
                  }}
                >
                  {subtitle}
                </Text>
              ) : (
                <View style={{ marginBottom: 22 }} />
              )}
            </Animated.View>

            <Animated.View
              key={`body-${step}`}
              entering={
                reduced
                  ? undefined
                  : FadeInDown.duration(500).delay(100).springify().damping(15)
              }
              style={{ flex: 1 }}
            >
              {children}
            </Animated.View>

            <View style={{ gap: 10, paddingTop: 12 }}>
              <PressableScale
                onPress={onNext}
                disabled={nextDisabled || loading}
                accessibilityRole="button"
                accessibilityLabel={nextLabel}
                style={{
                  opacity: nextDisabled || loading ? 0.55 : 1,
                  borderRadius: radii.pill,
                  overflow: "hidden",
                  ...shadows.goldGlow,
                }}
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
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.nightDeep} />
                  ) : (
                    <>
                      <Text
                        style={{
                          color: colors.nightDeep,
                          fontFamily: fonts.heading,
                          fontSize: 17,
                        }}
                      >
                        {nextLabel}
                      </Text>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.nightDeep}
                      />
                    </>
                  )}
                </LinearGradient>
              </PressableScale>
              {onBack ? (
                <PressableScale
                  onPress={onBack}
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                  style={{
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: radii.md,
                    paddingHorizontal: 20,
                    paddingVertical: 14,
                    borderWidth: 1.5,
                    borderColor: colors.nightBorder,
                    backgroundColor: "rgba(16, 10, 32, 0.35)",
                  }}
                >
                  <Text
                    style={{
                      color: colors.hudMuted,
                      fontFamily: fonts.bodySemibold,
                      fontSize: 16,
                    }}
                  >
                    Back
                  </Text>
                </PressableScale>
              ) : null}
            </View>
          </View>
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}
