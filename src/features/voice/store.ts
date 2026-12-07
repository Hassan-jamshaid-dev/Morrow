import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type VoicePrefs = {
  ttsEnabled: boolean;
  setTtsEnabled: (value: boolean) => void;
};

export const useVoicePrefs = create<VoicePrefs>()(
  persist(
    (set) => ({
      ttsEnabled: false,
      setTtsEnabled: (ttsEnabled) => set({ ttsEnabled }),
    }),
    {
      name: "morrow-voice-prefs",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
