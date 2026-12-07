import Constants from "expo-constants";

/** Optional public SDK key — never put a secret here. */
export function getRevenueCatApiKey(): string | null {
  const fromEnv = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY?.trim();
  if (fromEnv) return fromEnv;
  const extra = Constants.expoConfig?.extra as
    | { revenueCatApiKey?: string }
    | undefined;
  const fromExtra = extra?.revenueCatApiKey?.trim();
  return fromExtra || null;
}

export const SUBSCRIPTION_ENTITLEMENT = "morrow_plus";

/** Soft benefits only — never pay-to-win XP or streak protection. */
export const PLUS_BENEFITS = [
  "Higher daily AI companion message allowance (when enabled server-side)",
  "Cosmetic pack previews and early seasonal looks",
  "Optional voice preferences sync across devices (future)",
] as const;
