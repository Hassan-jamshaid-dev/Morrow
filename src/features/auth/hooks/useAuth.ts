import { useAuthStore } from "../store";

export function useAuth() {
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const isLoading = useAuthStore((s) => s.isLoading);
  const isInitialized = useAuthStore((s) => s.isInitialized);

  return {
    session,
    user,
    isLoading,
    isInitialized,
    isSignedIn: Boolean(session),
  };
}
