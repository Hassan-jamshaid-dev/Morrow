/**
 * Locked Morrow colour palette.
 * Screens and components must import these tokens — do not scatter raw hex values.
 */
export const colors = {
  warmIvory: "#F8F5EF",
  softSand: "#EAE3D8",
  dreamLavender: "#B8A6D9",
  mistyBlue: "#8C9FC5",
  sage: "#A9B99A",
  softTerracotta: "#D9A77E",
  deepCharcoalPlum: "#494454",
} as const;

export type MorrowColor = keyof typeof colors;
