import { isAuthBypassSession } from "@/lib/api/client";

import { useAuthStore } from "../store";

export function useAuth() {
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const isBypass = isAuthBypassSession(session);

  return {
    session,
    user,
    isLoading,
    isInitialized,
    isSignedIn: Boolean(session),
    isBypass,
  };
}
