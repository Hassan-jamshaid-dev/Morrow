import { Button, Screen, SoftCard, TextField } from "@/components/ui";
import { updateProfile } from "@/features/account/api";
import { useProfile } from "@/features/profile/hooks";
import { colors, fonts, useMotionPreference } from "@/theme";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Switch, Text, View } from "react-native";

const AVATARS = ["owl", "lantern", "leaf", "moon", "book"];

export default function SettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("owl");
  const [saving, setSaving] = useState(false);
  const preferReduced = useMotionPreference((s) => s.preferReducedMotion);
  const setPreferReduced = useMotionPreference((s) => s.setPreferReducedMotion);

  useEffect(() => {
    setName(profile?.display_name ?? "");
    setAvatar(profile?.avatar_id ?? "owl");
  }, [profile]);

  async function onSave() {
    setSaving(true);
    try {
      await updateProfile({
        display_name: name.trim() || null,
        avatar_id: avatar,
      });
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      await queryClient.invalidateQueries({ queryKey: ["companion"] });
      Alert.alert("Saved", "Profile updated everywhere.");
    } catch (error) {
      Alert.alert(
        "Could not save",
        error instanceof Error ? error.message : "Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen scroll>
      <TextField
        label="Display name"
        value={name}
        onChangeText={setName}
        placeholder="What should we call you?"
      />

      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 14,
        }}
      >
        Avatar
      </Text>
      <View className="mb-5 flex-row flex-wrap gap-2">
        {AVATARS.map((id) => (
          <Button
            key={id}
            title={id}
            variant={avatar === id ? "primary" : "ghost"}
            onPress={() => setAvatar(id)}
            accessibilityLabel={`Choose ${id} avatar`}
          />
        ))}
      </View>

      <SoftCard style={{ marginBottom: 16 }}>
        <View className="flex-row items-center justify-between">
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.bodySemibold,
                fontSize: 15,
              }}
            >
              Reduce motion
            </Text>
            <Text
              style={{
                marginTop: 4,
                color: colors.mistyBlue,
                fontFamily: fonts.body,
                fontSize: 12,
                lineHeight: 17,
              }}
            >
              Softens owl loops, bursts, and press scales. Also follows your
              system accessibility setting.
            </Text>
          </View>
          <Switch
            value={preferReduced}
            onValueChange={setPreferReduced}
            trackColor={{
              false: colors.softSand,
              true: colors.dreamLavender,
            }}
            accessibilityLabel="Prefer reduced motion"
          />
        </View>
      </SoftCard>

      <View className="gap-3">
        <Button title="Save profile" onPress={onSave} loading={saving} />
        <Button
          title="Notification preferences"
          variant="secondary"
          onPress={() => router.push("/settings/notifications")}
        />
        <Button
          title="Privacy, export & deletion"
          variant="ghost"
          onPress={() => router.push("/settings/privacy")}
        />
        <Button
          title="AI memories"
          variant="ghost"
          onPress={() => router.push("/companion/memories")}
        />
        <Button
          title="Subscriptions"
          variant="ghost"
          onPress={() => router.push("/subscriptions")}
        />
        <Button
          title="Switch companion"
          variant="ghost"
          onPress={() => router.push("/companions")}
        />
      </View>
    </Screen>
  );
}
