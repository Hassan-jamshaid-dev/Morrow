import { TextField } from "@/components/ui";
import { ChoiceChip } from "@/features/onboarding/components/ChoiceChip";
import { OnboardingShell } from "@/features/onboarding/components/OnboardingShell";
import {
  ACADEMIC_GOAL_OPTIONS,
  ROUTINE_OPTIONS,
  WELLBEING_GOAL_OPTIONS,
} from "@/features/onboarding/options";
import { useOnboardingStore } from "@/features/onboarding/store";
import { completeOnboarding } from "@/features/profile/api";
import { AnalyticsEvents } from "@/lib/analytics";
import { colors, fonts } from "@/theme";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Switch, Text, View } from "react-native";

export default function OnboardingScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);

  const step = useOnboardingStore((s) => s.step);
  const displayName = useOnboardingStore((s) => s.displayName);
  const academicGoals = useOnboardingStore((s) => s.academicGoals);
  const wellbeingGoals = useOnboardingStore((s) => s.wellbeingGoals);
  const preferredRoutine = useOnboardingStore((s) => s.preferredRoutine);
  const notificationPreferences = useOnboardingStore(
    (s) => s.notificationPreferences,
  );
  const next = useOnboardingStore((s) => s.next);
  const back = useOnboardingStore((s) => s.back);
  const setDisplayName = useOnboardingStore((s) => s.setDisplayName);
  const toggleAcademicGoal = useOnboardingStore((s) => s.toggleAcademicGoal);
  const toggleWellbeingGoal = useOnboardingStore((s) => s.toggleWellbeingGoal);
  const setPreferredRoutine = useOnboardingStore((s) => s.setPreferredRoutine);
  const setNotificationPreference = useOnboardingStore(
    (s) => s.setNotificationPreference,
  );
  const reset = useOnboardingStore((s) => s.reset);

  async function finishOnboarding() {
    if (!displayName.trim()) {
      Alert.alert("Name needed", "Pick a display name before finishing.");
      return;
    }

    setLoading(true);
    try {
      await completeOnboarding({
        displayName,
        academicGoals,
        wellbeingGoals,
        preferredRoutine: preferredRoutine || "flexible",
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
        subtitle="A calm companion for school days — soft progress, gentle routines, and a little owl by your side."
        onNext={next}
        nextLabel="Begin"
      >
        <View
          className="rounded-3xl p-5"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 16,
              lineHeight: 24,
            }}
          >
            This short tour helps Morrow feel like yours. No quizzes, no
            pressure — just a few preferences so Home starts friendly.
          </Text>
        </View>
      </OnboardingShell>
    );
  }

  if (step === 1) {
    return (
      <OnboardingShell
        step={step}
        title="Your privacy matters"
        subtitle="Morrow is built for students. We keep explanations clear and age-appropriate."
        onNext={next}
        onBack={back}
        nextLabel="I understand"
      >
        <View className="gap-3">
          {[
            "You control what you share inside the app.",
            "We do not ask for a mental-health intake or clinical screening.",
            "Private notes and wellbeing entries stay yours — never used for XP.",
            "You can change notification choices later in Profile.",
          ].map((item) => (
            <View
              key={item}
              className="rounded-2xl p-4"
              style={{ backgroundColor: colors.softSand }}
            >
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.body,
                  fontSize: 15,
                  lineHeight: 22,
                }}
              >
                {item}
              </Text>
            </View>
          ))}
        </View>
      </OnboardingShell>
    );
  }

  if (step === 2) {
    return (
      <OnboardingShell
        step={step}
        title="What should we call you?"
        subtitle="A first name or nickname is perfect."
        onNext={next}
        onBack={back}
        nextDisabled={!displayName.trim()}
      >
        <TextField
          label="Display name"
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="e.g. Avery"
          autoCapitalize="words"
          maxLength={40}
        />
      </OnboardingShell>
    );
  }

  if (step === 3) {
    return (
      <OnboardingShell
        step={step}
        title="Academic goals"
        subtitle="Pick any that feel true right now. You can change them later."
        onNext={next}
        onBack={back}
      >
        <View className="flex-row flex-wrap">
          {ACADEMIC_GOAL_OPTIONS.map((goal) => (
            <ChoiceChip
              key={goal}
              label={goal}
              selected={academicGoals.includes(goal)}
              onPress={() => toggleAcademicGoal(goal)}
            />
          ))}
        </View>
      </OnboardingShell>
    );
  }

  if (step === 4) {
    return (
      <OnboardingShell
        step={step}
        title="Wellbeing goals"
        subtitle="Soft intentions only — not a diagnosis checklist."
        onNext={next}
        onBack={back}
      >
        <View className="flex-row flex-wrap">
          {WELLBEING_GOAL_OPTIONS.map((goal) => (
            <ChoiceChip
              key={goal}
              label={goal}
              selected={wellbeingGoals.includes(goal)}
              onPress={() => toggleWellbeingGoal(goal)}
            />
          ))}
        </View>
      </OnboardingShell>
    );
  }

  if (step === 5) {
    return (
      <OnboardingShell
        step={step}
        title="Preferred routine"
        subtitle="When do you like checking in with your day?"
        onNext={next}
        onBack={back}
        nextDisabled={!preferredRoutine}
      >
        <View className="gap-3">
          {ROUTINE_OPTIONS.map((option) => {
            const selected = preferredRoutine === option.id;
            return (
              <Pressable
                key={option.id}
                onPress={() => setPreferredRoutine(option.id)}
                className="rounded-3xl p-4"
                style={{
                  backgroundColor: selected
                    ? colors.dreamLavender
                    : colors.softSand,
                }}
              >
                <Text
                  style={{
                    color: selected ? colors.warmIvory : colors.deepCharcoalPlum,
                    fontFamily: fonts.bodySemibold,
                    fontSize: 17,
                  }}
                >
                  {option.title}
                </Text>
                <Text
                  className="mt-1"
                  style={{
                    color: selected ? colors.warmIvory : colors.deepCharcoalPlum,
                    fontFamily: fonts.body,
                    fontSize: 14,
                    opacity: selected ? 0.9 : 0.75,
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

  if (step === 6) {
    return (
      <OnboardingShell
        step={step}
        title="Notifications"
        subtitle="Optional reminders with calm, neutral copy. Turn anything off anytime."
        onNext={next}
        onBack={back}
      >
        {(
          [
            ["reminders", "Task & habit reminders"],
            ["dailyDigest", "Gentle daily digest"],
            ["companionNudges", "Companion check-ins"],
          ] as const
        ).map(([key, label]) => (
          <View
            key={key}
            className="mb-3 flex-row items-center justify-between rounded-2xl px-4 py-3"
            style={{ backgroundColor: colors.softSand }}
          >
            <Text
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.bodyMedium,
                fontSize: 15,
                flex: 1,
                paddingRight: 12,
              }}
            >
              {label}
            </Text>
            <Switch
              value={notificationPreferences[key]}
              onValueChange={(value) => setNotificationPreference(key, value)}
              trackColor={{
                false: colors.softSand,
                true: colors.sage,
              }}
              thumbColor={colors.warmIvory}
            />
          </View>
        ))}
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell
      step={step}
      title="Meet your owl"
      subtitle="A quiet companion for the road ahead — growth, not grind."
      onNext={finishOnboarding}
      onBack={back}
      nextLabel="Enter Home"
      loading={loading}
    >
      <View
        className="items-center rounded-3xl px-6 py-10"
        style={{ backgroundColor: colors.softSand }}
      >
        <View
          className="mb-4 h-28 w-28 items-center justify-center rounded-full"
          style={{ backgroundColor: colors.dreamLavender }}
        >
          <Text style={{ fontSize: 48 }}>🦉</Text>
        </View>
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.heading,
            fontSize: 22,
          }}
        >
          Hatchling stage
        </Text>
        <Text
          className="mt-2 text-center"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 22,
            opacity: 0.8,
          }}
        >
          Your owl starts small and grows with steady habits. Cosmetics and
          worlds arrive in later chapters — for now, say hello.
        </Text>
      </View>
    </OnboardingShell>
  );
}
