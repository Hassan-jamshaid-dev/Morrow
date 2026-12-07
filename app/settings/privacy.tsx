import { Button, Screen } from "@/components/ui";
import { deleteAccount, exportOwnData } from "@/features/account/api";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function PrivacySettingsScreen() {
  const router = useRouter();
  const [busy, setBusy] = useState<"export" | "delete" | null>(null);

  async function onExport() {
    setBusy("export");
    try {
      const result = await exportOwnData();
      Alert.alert(
        "Export ready",
        `Your data snapshot was prepared (${result.bytes} bytes). Share or save the JSON file.`,
      );
    } catch (error) {
      Alert.alert(
        "Export failed",
        error instanceof Error ? error.message : "Try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  function onDelete() {
    Alert.alert(
      "Delete account?",
      "This removes your Morrow data. Deployed delete-account also removes the auth user. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setBusy("delete");
            try {
              await deleteAccount();
              router.replace("/(auth)/sign-in");
            } catch (error) {
              Alert.alert(
                "Deletion note",
                error instanceof Error
                  ? error.message
                  : "Could not finish deletion.",
              );
              router.replace("/(auth)/sign-in");
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );
  }

  return (
    <Screen scroll>
      <View
        className="mb-5 rounded-3xl p-5"
        style={{ backgroundColor: colors.softSand }}
      >
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.bodySemibold,
            fontSize: 16,
          }}
        >
          Your data
        </Text>
        <Text
          className="mt-2"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 14,
            lineHeight: 21,
            opacity: 0.85,
          }}
        >
          Export includes planner, habits, goals, journal, wellbeing, chat, and
          progress. Analytics never send journal or mood text.
        </Text>
      </View>

      <View className="gap-3">
        <Button
          title="Export my data"
          onPress={onExport}
          loading={busy === "export"}
          disabled={busy !== null}
        />
        <Button
          title="Delete account"
          variant="warm"
          onPress={onDelete}
          loading={busy === "delete"}
          disabled={busy !== null}
        />
        <Button
          title="Review AI memories"
          variant="ghost"
          onPress={() => router.push("/companion/memories")}
        />
      </View>
    </Screen>
  );
}
