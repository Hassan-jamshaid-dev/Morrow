import { supabase, type Profile } from "@/lib/supabase";

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export type CompleteOnboardingInput = {
  displayName: string;
  academicGoals: string[];
  wellbeingGoals: string[];
  preferredRoutine: string;
  notificationPreferences: {
    reminders: boolean;
    dailyDigest: boolean;
    companionNudges: boolean;
  };
  timezone?: string;
};

export async function completeOnboarding(input: CompleteOnboardingInput) {
  const { error } = await supabase.rpc("complete_onboarding", {
    p_display_name: input.displayName.trim(),
    p_academic_goals: input.academicGoals,
    p_wellbeing_goals: input.wellbeingGoals,
    p_preferred_routine: input.preferredRoutine,
    p_notification_preferences: input.notificationPreferences,
    p_timezone: input.timezone,
  });

  if (error) {
    throw error;
  }
}
