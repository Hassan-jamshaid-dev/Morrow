import { getRevenueCatApiKey } from "@/features/subscriptions/config";
import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";

type PurchasesState = {
  configured: boolean;
  loading: boolean;
  isPlus: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const PurchasesContext = createContext<PurchasesState>({
  configured: false,
  loading: false,
  isPlus: false,
  error: null,
  refresh: async () => undefined,
});

export function usePurchases() {
  return useContext(PurchasesContext);
}

export function PurchasesProvider({ children }: { children: ReactNode }) {
  const apiKey = getRevenueCatApiKey();
  const [loading, setLoading] = useState(Boolean(apiKey));
  const [isPlus, setIsPlus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    if (!apiKey) {
      setLoading(false);
      setIsPlus(false);
      return;
    }
    setLoading(true);
    try {
      const Purchases = (await import("react-native-purchases")).default;
      const info = await Purchases.getCustomerInfo();
      setIsPlus(Boolean(info.entitlements.active["morrow_plus"]));
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not refresh entitlements",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!apiKey) {
        setLoading(false);
        return;
      }
      try {
        const Purchases = (await import("react-native-purchases")).default;
        Purchases.configure({
          apiKey,
          appUserID: null,
        });
        if (Platform.OS === "android") {
          // Android uses the same public SDK key from RevenueCat project
        }
        if (!cancelled) await refresh();
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "RevenueCat unavailable in this build",
          );
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  const value = useMemo(
    () => ({
      configured: Boolean(apiKey),
      loading,
      isPlus,
      error,
      refresh,
    }),
    [apiKey, loading, isPlus, error],
  );

  return (
    <PurchasesContext.Provider value={value}>
      {children}
    </PurchasesContext.Provider>
  );
}
