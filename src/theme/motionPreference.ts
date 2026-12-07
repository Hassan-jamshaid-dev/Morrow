import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type MotionPrefState = {
  /** App-level override: when true, reduce motion even if OS allows it */
  preferReducedMotion: boolean;
  setPreferReducedMotion: (value: boolean) => void;
};

export const useMotionPreference = create<MotionPrefState>()(
  persist(
    (set) => ({
      preferReducedMotion: false,
      setPreferReducedMotion: (preferReducedMotion) =>
        set({ preferReducedMotion }),
    }),
    {
      name: "morrow-motion-pref",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
