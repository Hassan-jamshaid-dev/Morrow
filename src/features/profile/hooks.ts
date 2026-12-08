import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { AUTH_BYPASS_USER_ID, type Profile } from "@/lib/api";

import { fetchProfile } from "./api";

const BYPASS_PROFILE: Profile = {
  id: AUTH_BYPASS_USER_ID,
  display_name: "Test Explorer",
  avatar_id: null,
  timezone: null,
  onboarding_completed: true,
  academic_goals: null,
  wellbeing_goals: null,
  preferred_routine: null,
  notification_preferences: null,
  created_at: new Date(0).toISOString(),
  updated_at: new Date(0).toISOString(),
};

export function useProfile() {
  const { user, isSignedIn, isBypass } = useAuth();

  return useQuery({
    queryKey: ["profile", user?.id, isBypass ? "bypass" : "live"],
    queryFn: () => (isBypass ? BYPASS_PROFILE : fetchProfile(user!.id)),
    enabled: isSignedIn && Boolean(user?.id),
    staleTime: 30_000,
  });
}
