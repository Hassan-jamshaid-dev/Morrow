import { Button, PressableScale } from "@/components/ui";
import { colors, fonts, radii, shadows, useReducedMotion } from "@/theme";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { ImageBackground, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { ONBOARDING_STEP_COUNT } from "../store";

const worldBg = require("../../../../assets/world/home-night.jpg");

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
      duration: reduced ? 0 : 320,
    });
  }, [progress, reduced, step]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(progress.value * 100, 8)}%`,
  }));

  return (
    <ImageBackground source={worldBg} style={{ flex: 1 }} resizeMode="cover">
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(18, 14, 36, 0.55)",
        }}
      >
        <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right", "bottom"]}>
          <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 12, paddingBottom: 16 }}>
            <View
              style={{
                height: 6,
                borderRadius: radii.pill,
                backgroundColor: colors.xpTrack,
                overflow: "hidden",
                marginBottom: 28,
              }}
            >
              <Animated.View
                style={[
                  {
                    height: "100%",
                    borderRadius: radii.pill,
                    backgroundColor: colors.gold,
                  },
                  fillStyle,
                ]}
              />
            </View>

            {hero ? (
              <Animated.View
                entering={reduced ? undefined : FadeIn.duration(420)}
                style={{ alignItems: "center", marginBottom: 16 }}
              >
                {hero}
              </Animated.View>
            ) : null}

            <Animated.View
              key={`copy-${step}`}
              entering={reduced ? undefined : FadeInDown.duration(380).delay(40)}
            >
              <Text
                style={{
                  color: colors.hudText,
                  fontFamily: fonts.brand,
                  fontSize: 30,
                  lineHeight: 36,
                  marginBottom: 8,
                  textAlign: hero ? "center" : "left",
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
              entering={reduced ? undefined : FadeInDown.duration(400).delay(80)}
              style={{ flex: 1 }}
            >
              {children}
            </Animated.View>

            <View style={{ gap: 10, paddingTop: 12 }}>
              <Button
                title={nextLabel}
                onPress={onNext}
                disabled={nextDisabled}
                loading={loading}
                variant="warm"
                style={{
                  borderRadius: radii.pill,
                  backgroundColor: colors.ctaPeach,
                  ...shadows.goldGlow,
                }}
              />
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
