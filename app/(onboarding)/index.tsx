import { AnimatedOwl } from "@/features/companion/components/AnimatedOwl";
import { ChoiceChip } from "@/features/onboarding/components/ChoiceChip";
import { OnboardingShell } from "@/features/onboarding/components/OnboardingShell";
import {
  INTEREST_OPTIONS,
  PACE_OPTIONS,
  type InterestId,
} from "@/features/onboarding/options";
import { useOnboardingStore } from "@/features/onboarding/store";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { completeOnboarding } from "@/features/profile/api";
import { useProfile } from "@/features/profile/hooks";
import { AnalyticsEvents } from "@/lib/analytics";
import { colors, fonts, radii } from "@/theme";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

function resolveDisplayName(
  profileName: string | null | undefined,
  email: string | null | undefined,
) {
  const fromProfile = profileName?.trim();
  if (fromProfile) return fromProfile;
  const local = email?.split("@")[0]?.trim();
  if (local) return local;
  return "Friend";
}

export default function OnboardingScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const [loading, setLoading] = useState(false);

  const step = useOnboardingStore((s) => s.step);
  const interests = useOnboardingStore((s) => s.interests);
  const pace = useOnboardingStore((s) => s.pace);
  const notificationPreferences = useOnboardingStore(
    (s) => s.notificationPreferences,
  );
  const next = useOnboardingStore((s) => s.next);
  const back = useOnboardingStore((s) => s.back);
  const toggleInterest = useOnboardingStore((s) => s.toggleInterest);
  const setPace = useOnboardingStore((s) => s.setPace);
  const reset = useOnboardingStore((s) => s.reset);

  const displayName = useMemo(
    () => resolveDisplayName(profile?.display_name, user?.email),
    [profile?.display_name, user?.email],
  );

  async function finishOnboarding() {
    if (!pace) {
      Alert.alert("Pick a pace", "Choose how much you want to take on.");
      return;
    }

    const academicGoals = INTEREST_OPTIONS.filter(
      (option) =>
        option.bucket === "academic" && interests.includes(option.id),
    ).map((option) => option.label);

    const wellbeingGoals = INTEREST_OPTIONS.filter(
      (option) =>
        option.bucket === "wellbeing" && interests.includes(option.id),
    ).map((option) => option.label);

    setLoading(true);
    try {
      await completeOnboarding({
        displayName,
        academicGoals,
        wellbeingGoals,
        preferredRoutine: pace,
        notificationPreferences,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      AnalyticsEvents.onboardingComplete();
      reset();
      router.replace("/(tabs)");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Please try again.";
      Alert.alert("Could not finish onboarding", message);
    } finally {
      setLoading(false);
    }
  }

  if (step === 0) {
    return (
      <OnboardingShell
        step={step}
        title="Welcome to Morrow"
        subtitle="A little progress, every day."
        onNext={next}
        nextLabel="Get Started"
        hero={
          <AnimatedOwl
            state="welcoming"
            size={132}
            showCaption={false}
            outfitColor={colors.dreamLavender}
          />
        }
      >
        <View
          style={{
            borderRadius: radii.xl,
            padding: 18,
            backgroundColor: colors.nightGlass,
            borderWidth: 1,
            borderColor: colors.nightBorder,
          }}
        >
          <Text
            style={{
              color: colors.hudMuted,
              fontFamily: fonts.body,
              fontSize: 15,
              lineHeight: 22,
              textAlign: "center",
            }}
          >
            Meet your owl companion and grow a cozy world alongside school,
            habits, and gentle wellbeing.
          </Text>
        </View>
      </OnboardingShell>
    );
  }

  if (step === 1) {
    return (
      <OnboardingShell
        step={step}
        title="What do you want to work on?"
        subtitle="Pick as many as you like — you can change them later."
        onNext={next}
        onBack={back}
        nextDisabled={interests.length === 0}
        nextLabel="Continue"
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {INTEREST_OPTIONS.map((option) => (
            <ChoiceChip
              key={option.id}
              label={option.label}
              selected={interests.includes(option.id as InterestId)}
              onPress={() => toggleInterest(option.id)}
            />
          ))}
        </View>
      </OnboardingShell>
    );
  }

  if (step === 2) {
    return (
      <OnboardingShell
        step={step}
        title="How much do you want to take on?"
        subtitle="Choose a daily pace that feels kind, not heavy."
        onNext={next}
        onBack={back}
        nextDisabled={!pace}
        nextLabel="Continue"
      >
        <View style={{ gap: 12 }}>
          {PACE_OPTIONS.map((option) => {
            const selected = pace === option.id;
            return (
              <Pressable
                key={option.id}
                onPress={() => setPace(option.id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={{
                  borderRadius: radii.xl,
                  padding: 16,
                  backgroundColor: selected
                    ? colors.dreamLavender
                    : colors.nightGlass,
                  borderWidth: 1,
                  borderColor: selected ? colors.goldSoft : colors.nightBorder,
                }}
              >
                <Text
                  style={{
                    color: selected ? colors.nightDeep : colors.hudText,
                    fontFamily: fonts.bodySemibold,
                    fontSize: 17,
                  }}
                >
                  {option.title}
                </Text>
                <Text
                  style={{
                    marginTop: 4,
                    color: selected ? colors.nightDeep : colors.hudMuted,
                    fontFamily: fonts.body,
                    fontSize: 14,
                    lineHeight: 20,
                    opacity: selected ? 0.9 : 1,
                  }}
                >
                  {option.description}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      step={step}
      title="Your world is waiting."
      subtitle="Step into Morrow — your owl is ready when you are."
      onNext={finishOnboarding}
      onBack={back}
      nextLabel="Enter Morrow"
      loading={loading}
      hero={
        <AnimatedOwl
          state="celebrating"
          size={140}
          showCaption={false}
          outfitColor={colors.dreamLavender}
        />
      }
    >
      <View
        style={{
          borderRadius: radii.xl,
          padding: 18,
          backgroundColor: colors.nightGlass,
          borderWidth: 1,
          borderColor: colors.nightBorder,
          alignItems: "center",
        }}
      >
        <Text
          style={{
            color: colors.hudMuted,
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 22,
            textAlign: "center",
          }}
        >
          Preferences are saved. No goals created yet — you set the pace from
          Home.
        </Text>
      </View>
    </OnboardingShell>
  );
}
