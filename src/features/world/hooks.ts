import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";

import * as api from "./api";

export function useWorldCatalog() {
  const worlds = useQuery({
    queryKey: ["worlds"],
    queryFn: api.listWorlds,
    staleTime: 60_000,
  });
  const locations = useQuery({
    queryKey: ["locations"],
    queryFn: api.listLocations,
    staleTime: 60_000,
  });
  return { worlds, locations };
}

export function useWorldProgress() {
  const { user } = useAuth();
  const worldUnlocks = useQuery({
    queryKey: ["world-unlocks", user?.id],
    queryFn: () => api.listWorldUnlocks(user!.id),
    enabled: Boolean(user?.id),
  });
  const locationUnlocks = useQuery({
    queryKey: ["location-unlocks", user?.id],
    queryFn: () => api.listLocationUnlocks(user!.id),
    enabled: Boolean(user?.id),
  });
  const state = useQuery({
    queryKey: ["world-state", user?.id],
    queryFn: () => api.fetchWorldState(user!.id),
    enabled: Boolean(user?.id),
  });

  return { worldUnlocks, locationUnlocks, state };
}

export function useWorldMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["world-state"] });
    queryClient.invalidateQueries({ queryKey: ["world-unlocks"] });
    queryClient.invalidateQueries({ queryKey: ["location-unlocks"] });
    queryClient.invalidateQueries({ queryKey: ["companion"] });
  };

  return {
    setLocation: useMutation({
      mutationFn: api.setCurrentLocation,
      onSuccess: invalidate,
    }),
    setWorld: useMutation({
      mutationFn: api.setCurrentWorld,
      onSuccess: invalidate,
    }),
  };
}

export function useCurrentEnvironment() {
  const { locations } = useWorldCatalog();
  const { state } = useWorldProgress();
  const locationId = state.data?.current_location_id;
  const location =
    locations.data?.find((row) => row.id === locationId) ??
    locations.data?.find((row) => row.id === "nest_clearing") ??
    null;
  const worldId = state.data?.current_world_id ?? location?.world_id ?? null;
  return { location, worldId, state: state.data };
}
