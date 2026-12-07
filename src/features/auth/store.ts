import type { ApiSession, ApiUser } from "@/lib/api";
import { create } from "zustand";

type AuthState = {
  session: ApiSession | null;
  user: ApiUser | null;
  isLoading: boolean;
  isInitialized: boolean;
  setSession: (session: ApiSession | null) => void;
  setLoading: (isLoading: boolean) => void;
  setInitialized: (isInitialized: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  isLoading: true,
  isInitialized: false,
  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
      isLoading: false,
    }),
  setLoading: (isLoading) => set({ isLoading }),
  setInitialized: (isInitialized) => set({ isInitialized }),
}));
