import type { ReactNode } from "react";

/**
 * No-op stub. Morrow does not use RevenueCat or subscriptions.
 * Kept so any stale imports compile without prompting purchases.
 */
export function PurchasesProvider({ children }: { children: ReactNode }) {
  return children;
}

export function usePurchases() {
  return {
    configured: false,
    loading: false,
    isPlus: false,
    error: null as string | null,
    refresh: async () => undefined,
  };
}
