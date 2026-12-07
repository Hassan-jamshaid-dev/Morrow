import { Button, Screen } from "@/components/ui";
import { colors, fonts } from "@/theme";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { ONBOARDING_STEP_COUNT } from "../store";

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
}: OnboardingShellProps) {
  return (
    <Screen scroll>
      <View className="mb-6 mt-2 flex-row gap-1.5">
        {Array.from({ length: ONBOARDING_STEP_COUNT }).map((_, index) => (
          <View
            key={index}
            className="h-1.5 flex-1 rounded-full"
            style={{
              backgroundColor:
                index <= step ? colors.dreamLavender : colors.softSand,
            }}
          />
        ))}
      </View>

      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.brand,
          fontSize: 28,
        }}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text
          className="mb-6"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 16,
            lineHeight: 24,
            opacity: 0.85,
          }}
        >
          {subtitle}
        </Text>
      ) : (
        <View className="mb-6" />
      )}

      <View className="flex-1">{children}</View>

      <View className="mt-8 gap-3 pb-4">
        <Button
          title={nextLabel}
          onPress={onNext}
          disabled={nextDisabled}
          loading={loading}
        />
        {onBack ? (
          <Button title="Back" variant="ghost" onPress={onBack} />
        ) : null}
      </View>
    </Screen>
  );
}
