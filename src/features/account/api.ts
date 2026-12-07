import {
  cacheDirectory,
  writeAsStringAsync,
} from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { AnalyticsEvents } from "@/lib/analytics";
import { api, http } from "@/lib/api";

export async function updateProfile(patch: {
  display_name?: string | null;
  avatar_id?: string | null;
  timezone?: string | null;
  notification_preferences?: Record<string, boolean>;
}) {
  const {
    data: { user },
  } = await api.auth.getUser();
  if (!user) throw new Error("Not signed in");

  const { data, error } = await api
    .from("profiles")
    .update(patch)
    .eq("id", user.id)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function exportOwnData() {
  const { data, error } = await api.rpc("export_own_data");
  if (error) throw error;

  const json = JSON.stringify(data, null, 2);
  if (!cacheDirectory) {
    throw new Error("File cache is unavailable on this device.");
  }
  const path = `${cacheDirectory}morrow-export-${Date.now()}.json`;
  await writeAsStringAsync(path, json);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(path, {
      mimeType: "application/json",
      dialogTitle: "Export Morrow data",
    });
  }

  AnalyticsEvents.accountExport();
  return { path, bytes: json.length };
}

export async function deleteAccount() {
  AnalyticsEvents.accountDeleteRequested();
  await http.delete("/api/auth/account");
  await api.auth.signOut();
}
