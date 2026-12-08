import type { OwlState } from "@/features/companion/components/AnimatedOwl";
import { create } from "zustand";

import type { ProgressionEvent } from "./types";

type CelebrationState = {
  event: ProgressionEvent | null;
  owlState: OwlState;
  burstActive: boolean;
  publish: (event: ProgressionEvent) => void;
  clearBurst: () => void;
  clearEvent: () => void;
  setOwlState: (state: OwlState) => void;
};

let clearTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Lightweight in-app bus for owl mood + celebration overlays.
 * Does not award XP — only reflects server outcomes.
 */
export const useCelebrationBus = create<CelebrationState>((set) => ({
  event: null,
  owlState: "welcoming",
  burstActive: false,
  publish: (event) => {
    if (clearTimer) clearTimeout(clearTimer);
    const showBurst =
      event.tier === "interface" || event.tier === "major";
    set({
      event,
      owlState: event.owlState,
      burstActive: showBurst,
    });
    // Level-up waits for explicit dismiss via LevelUpOverlay.
    if (event.leveledUp) return;
    const hold =
      event.tier === "major" ? 4200 : event.tier === "interface" ? 2800 : 1600;
    clearTimer = setTimeout(() => {
      set((s) => ({
        event: null,
        burstActive: false,
        owlState:
          s.owlState === "celebrating" || s.owlState === "excited"
            ? "happy"
            : s.owlState === "thinking"
              ? "idle"
              : "idle",
      }));
    }, hold);
  },
  clearBurst: () => set({ burstActive: false }),
  clearEvent: () =>
    set({
      event: null,
      burstActive: false,
      owlState: "happy",
    }),
  setOwlState: (owlState) => set({ owlState }),
}));
