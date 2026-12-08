import { create } from "zustand";

import type { InterestId, PaceId } from "./options";

export type NotificationPreferences = {
  reminders: boolean;
  dailyDigest: boolean;
  companionNudges: boolean;
};

type OnboardingState = {
  step: number;
  interests: InterestId[];
  pace: PaceId | "";
  notificationPreferences: NotificationPreferences;
  setStep: (step: number) => void;
  next: () => void;
  back: () => void;
  toggleInterest: (interest: InterestId) => void;
  setPace: (pace: PaceId) => void;
  reset: () => void;
};

const initialNotifications: NotificationPreferences = {
  reminders: true,
  dailyDigest: false,
  companionNudges: true,
};

export const ONBOARDING_STEP_COUNT = 4;

export const useOnboardingStore = create<OnboardingState>((set) => ({
  step: 0,
  interests: [],
  pace: "",
  notificationPreferences: initialNotifications,
  setStep: (step) => set({ step }),
  next: () =>
    set((state) => ({
      step: Math.min(state.step + 1, ONBOARDING_STEP_COUNT - 1),
    })),
  back: () => set((state) => ({ step: Math.max(state.step - 1, 0) })),
  toggleInterest: (interest) =>
    set((state) => ({
      interests: state.interests.includes(interest)
        ? state.interests.filter((item) => item !== interest)
        : [...state.interests, interest],
    })),
  setPace: (pace) => set({ pace }),
  reset: () =>
    set({
      step: 0,
      interests: [],
      pace: "",
      notificationPreferences: initialNotifications,
    }),
}));
