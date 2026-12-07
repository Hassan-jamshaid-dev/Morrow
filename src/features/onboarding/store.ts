import { create } from "zustand";

export type NotificationPreferences = {
  reminders: boolean;
  dailyDigest: boolean;
  companionNudges: boolean;
};

type OnboardingState = {
  step: number;
  displayName: string;
  academicGoals: string[];
  wellbeingGoals: string[];
  preferredRoutine: string;
  notificationPreferences: NotificationPreferences;
  setStep: (step: number) => void;
  next: () => void;
  back: () => void;
  setDisplayName: (displayName: string) => void;
  toggleAcademicGoal: (goal: string) => void;
  toggleWellbeingGoal: (goal: string) => void;
  setPreferredRoutine: (preferredRoutine: string) => void;
  setNotificationPreference: (
    key: keyof NotificationPreferences,
    value: boolean,
  ) => void;
  reset: () => void;
};

const initialNotifications: NotificationPreferences = {
  reminders: true,
  dailyDigest: false,
  companionNudges: true,
};

export const ONBOARDING_STEP_COUNT = 8;

export const useOnboardingStore = create<OnboardingState>((set) => ({
  step: 0,
  displayName: "",
  academicGoals: [],
  wellbeingGoals: [],
  preferredRoutine: "",
  notificationPreferences: initialNotifications,
  setStep: (step) => set({ step }),
  next: () =>
    set((state) => ({
      step: Math.min(state.step + 1, ONBOARDING_STEP_COUNT - 1),
    })),
  back: () => set((state) => ({ step: Math.max(state.step - 1, 0) })),
  setDisplayName: (displayName) => set({ displayName }),
  toggleAcademicGoal: (goal) =>
    set((state) => ({
      academicGoals: state.academicGoals.includes(goal)
        ? state.academicGoals.filter((item) => item !== goal)
        : [...state.academicGoals, goal],
    })),
  toggleWellbeingGoal: (goal) =>
    set((state) => ({
      wellbeingGoals: state.wellbeingGoals.includes(goal)
        ? state.wellbeingGoals.filter((item) => item !== goal)
        : [...state.wellbeingGoals, goal],
    })),
  setPreferredRoutine: (preferredRoutine) => set({ preferredRoutine }),
  setNotificationPreference: (key, value) =>
    set((state) => ({
      notificationPreferences: {
        ...state.notificationPreferences,
        [key]: value,
      },
    })),
  reset: () =>
    set({
      step: 0,
      displayName: "",
      academicGoals: [],
      wellbeingGoals: [],
      preferredRoutine: "",
      notificationPreferences: initialNotifications,
    }),
}));
