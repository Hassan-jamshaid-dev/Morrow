import { api, type CompanionCharacter, type CompanionProfile } from "@/lib/api";

export async function listCompanionCharacters(): Promise<CompanionCharacter[]> {
  const { data, error } = await api
    .from("companion_characters")
    .select("*")
    .eq("is_available", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function listUnlockedCompanions(): Promise<CompanionCharacter[]> {
  const { data, error } = await api.rpc("list_unlocked_companions");
  if (error) throw error;
  return (data ?? []) as CompanionCharacter[];
}

export async function setActiveCompanion(
  companionId: string,
): Promise<CompanionProfile> {
  const { data, error } = await api.rpc("set_active_companion", {
    p_companion_id: companionId,
  });
  if (error) throw error;
  return data as CompanionProfile;
}
