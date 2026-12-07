import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import { fetchProfile } from "./api";

export function useProfile() {
  const { user, isSignedIn } = useAuth();

  return useQuery({
    queryKey: ["profile", user?.id],
    queryFn: () => fetchProfile(user!.id),
    enabled: isSignedIn && Boolean(user?.id),
    staleTime: 30_000,
  });
}
