import {
  supabase,
  type Location,
  type UserLocationUnlock,
  type UserWorldState,
  type UserWorldUnlock,
  type World,
} from "@/lib/supabase";

export async function listWorlds(): Promise<World[]> {
  const { data, error } = await supabase
    .from("worlds")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listLocations(): Promise<Location[]> {
  const { data, error } = await supabase
    .from("locations")
    .select("*")
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listWorldUnlocks(
  userId: string,
): Promise<UserWorldUnlock[]> {
  const { data, error } = await supabase
    .from("user_world_unlocks")
    .select("*")
    .eq("user_id", userId);
  if (error) throw error;
  return data ?? [];
}

export async function listLocationUnlocks(
  userId: string,
): Promise<UserLocationUnlock[]> {
  const { data, error } = await supabase
    .from("user_location_unlocks")
    .select("*")
    .eq("user_id", userId);
  if (error) throw error;
  return data ?? [];
}

export async function fetchWorldState(
  userId: string,
): Promise<UserWorldState | null> {
  const { data, error } = await supabase
    .from("user_world_state")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function setCurrentLocation(
  locationId: string,
): Promise<UserWorldState> {
  const { data, error } = await supabase.rpc<UserWorldState>("set_current_location", {
    p_location_id: locationId,
  });
  if (error) throw error;
  return data;
}

export async function setCurrentWorld(worldId: string): Promise<UserWorldState> {
  const { data, error } = await supabase.rpc<UserWorldState>("set_current_world", {
    p_world_id: worldId,
  });
  if (error) throw error;
  return data;
}
