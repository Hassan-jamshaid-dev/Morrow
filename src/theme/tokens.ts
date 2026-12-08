import { colors } from "./colors";

/** 4pt-based spacing scale */
export const space = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 32,
  8: 40,
  9: 48,
  10: 64,
} as const;

/** Consistent corner radii — prefer these over ad-hoc values */
export const radii = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

/** Soft elevation — light surfaces + night-game HUD glow */
export const shadows = {
  soft: {
    shadowColor: colors.deepCharcoalPlum,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  lift: {
    shadowColor: colors.deepCharcoalPlum,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 4,
  },
  glow: {
    shadowColor: colors.dreamLavender,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 6,
  },
  goldGlow: {
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 18,
    elevation: 8,
  },
} as const;

export const motion = {
  pressScale: 0.97,
  cardPressScale: 0.985,
  fast: 160,
  base: 280,
  slow: 480,
  breathe: 2400,
  blinkMin: 2200,
  blinkMax: 4800,
} as const;
