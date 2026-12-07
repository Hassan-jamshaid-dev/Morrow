import { AuthProvider } from "@/features/auth/AuthProvider";
import { NetSync } from "@/features/offline/NetSync";
import { ProgressionHost } from "@/features/progression/ProgressionHost";
import { PurchasesProvider } from "@/features/subscriptions/PurchasesProvider";
import { writeJson, readJson } from "@/lib/storage";
import {
  QueryClient,
  QueryClientProvider,
  dehydrate,
  hydrate,
} from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { View } from "react-native";

type AppProvidersProps = {
  children: ReactNode;
};

const CACHE_KEY = "morrow-query-cache-v1";

/** Persist a slim cache of planner/habits queries for offline reads. */
async function persistClient(client: QueryClient) {
  const dehydrated = dehydrate(client, {
    shouldDehydrateQuery: (query) => {
      const key = String(query.queryKey[0] ?? "");
      return ["tasks", "habits", "goals", "subjects", "player-progress"].includes(
        key,
      );
    },
  });
  await writeJson(CACHE_KEY, dehydrated);
}

export function AppProviders({ children }: AppProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
            gcTime: 1000 * 60 * 60 * 6,
            networkMode: "offlineFirst",
          },
          mutations: {
            networkMode: "offlineFirst",
          },
        },
      }),
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const cached = await readJson<unknown>(CACHE_KEY);
      if (cached && mounted) {
        hydrate(queryClient, cached as never);
      }
      if (mounted) setReady(true);
    })();

    const unsub = queryClient.getQueryCache().subscribe(() => {
      persistClient(queryClient).catch(() => undefined);
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [queryClient]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <NetSync />
      <PurchasesProvider>
        <AuthProvider>
          <View style={{ flex: 1 }}>
            {children}
            <ProgressionHost />
          </View>
        </AuthProvider>
      </PurchasesProvider>
    </QueryClientProvider>
  );
}
