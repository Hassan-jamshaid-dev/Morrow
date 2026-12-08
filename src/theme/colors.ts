/**
 * Morrow colour palette — cozy night-game world.
 * Screens and components must import these tokens — do not scatter raw hex values.
 */
export const colors = {
  /** Legacy light surfaces (auth, secondary screens) */
  warmIvory: "#F8F5EF",
  softSand: "#EAE3D8",
  dreamLavender: "#B8A6D9",
  mistyBlue: "#8C9FC5",
  sage: "#A9B99A",
  softTerracotta: "#D9A77E",
  deepCharcoalPlum: "#494454",

  /** Night-world game surfaces (Home, HUD, tabs) */
  nightSky: "#1A1430",
  nightDeep: "#120E24",
  nightPanel: "rgba(28, 22, 48, 0.78)",
  nightPanelSolid: "#241C3A",
  nightGlass: "rgba(36, 28, 58, 0.72)",
  nightBorder: "rgba(184, 166, 217, 0.28)",
  gold: "#E8C56A",
  goldSoft: "#F0D78A",
  coinAmber: "#E0A85C",
  starGlow: "#FFE8A3",
  xpFill: "#C4B0E8",
  xpTrack: "rgba(255, 255, 255, 0.14)",
  hudText: "#F4F0FA",
  hudMuted: "rgba(244, 240, 250, 0.72)",
  ctaPeach: "#E8B897",
  glowLavender: "rgba(184, 166, 217, 0.45)",
} as const;

export type MorrowColor = keyof typeof colors;
