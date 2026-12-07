import {
  cacheDirectory,
  writeAsStringAsync,
} from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

import { AnalyticsEvents } from "@/lib/analytics";
import { supabase } from "@/lib/supabase";

export async function updateProfile(patch: {
  display_name?: string | null;
  avatar_id?: string | null;
  timezone?: string | null;
  notification_preferences?: Record<string, boolean>;
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");

  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", user.id)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function exportOwnData() {
  const { data, error } = await supabase.rpc("export_own_data");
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

  // Prefer Edge Function (deletes auth user + cascades). Fallback to app-data wipe.
  const { error: fnError } = await supabase.functions.invoke("delete-account", {
    body: {},
  });

  if (fnError) {
    const { error } = await supabase.rpc("delete_own_app_data");
    if (error) throw error;
    await supabase.auth.signOut();
    throw new Error(
      "App data cleared. Deploy the delete-account Edge Function (with service role) to fully remove the auth user.",
    );
  }

  await supabase.auth.signOut();
}
