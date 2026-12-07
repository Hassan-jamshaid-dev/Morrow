/** XP required to advance from level L to L+1 */
export function xpToAdvanceFrom(level: number): number {
  return 100 + 25 * (Math.max(level, 1) - 1);
}

/** Cumulative XP required to reach the start of `level` (level 1 => 0) */
export function cumulativeXpForLevel(level: number): number {
  const L = Math.max(level, 1);
  let total = 0;
  for (let i = 1; i < L; i += 1) {
    total += xpToAdvanceFrom(i);
  }
  return total;
}

export function levelProgress(totalXp: number, level: number) {
  const floor = cumulativeXpForLevel(level);
  const need = xpToAdvanceFrom(level);
  const into = Math.max(0, totalXp - floor);
  return {
    intoLevel: Math.min(into, need),
    needed: need,
    ratio: need <= 0 ? 1 : Math.min(into / need, 1),
  };
}
