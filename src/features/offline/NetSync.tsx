import { flushMutationQueue } from "@/features/offline/mutationQueue";
import { invalidateProgressionQueries } from "@/features/progression/invalidate";
import NetInfo from "@react-native-community/netinfo";
import { onlineManager, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

/** Keeps React Query online state in sync and flushes offline mutation queue. */
export function NetSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    onlineManager.setEventListener((setOnline) =>
      NetInfo.addEventListener((state) => {
        const online = Boolean(
          state.isConnected && state.isInternetReachable !== false,
        );
        setOnline(online);
        if (online) {
          flushMutationQueue()
            .then(() => invalidateProgressionQueries(queryClient))
            .catch(() => undefined);
        }
      }),
    );
  }, [queryClient]);

  return null;
}
