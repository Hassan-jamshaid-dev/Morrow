import { Button, Screen } from "@/components/ui";
import { updateProfile } from "@/features/account/api";
import {
  parseNotificationPreferences,
  syncScheduledNotifications,
} from "@/features/notifications/api";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  type NotificationPreferences,
} from "@/features/notifications/types";
import { useProfile } from "@/features/profile/hooks";
import { colors, fonts } from "@/theme";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

const TOGGLES: { key: keyof NotificationPreferences; label: string; hint: string }[] = [
  { key: "reminders", label: "Reminders master", hint: "Turns all local reminder schedules on or off." },
  { key: "assignments", label: "Assignments", hint: "Upcoming planner items." },
  { key: "habits", label: "Habits", hint: "Neutral habit nudges." },
  { key: "goals", label: "Goals", hint: "Soft goal check-ins." },
  { key: "study", label: "Study window", hint: "Optional afternoon study prompt." },
  { key: "eveningReflection", label: "Evening reflection", hint: "Optional — never discloses journal content." },
  { key: "challenges", label: "Challenges", hint: "Challenge progress updates." },
  { key: "companionNudges", label: "Companion nudges", hint: "Non-guilt companion tips (no lonely-owl copy)." },
  { key: "dailyDigest", label: "Daily digest", hint: "A short day overview if enabled." },
];

export default function NotificationSettingsScreen() {
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const [prefs, setPrefs] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPrefs(parseNotificationPreferences(profile?.notification_preferences));
  }, [profile?.notification_preferences]);

  function toggle(key: keyof NotificationPreferences) {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function onSave() {
    setSaving(true);
    try {
      await updateProfile({ notification_preferences: prefs });
      const result = await syncScheduledNotifications(prefs);
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      if (result.permissionDenied) {
        Alert.alert(
          "Permission needed",
          "Preferences saved. Enable notifications in system settings to receive reminders.",
        );
      } else {
        Alert.alert(
          "Saved",
          `Preferences updated. ${result.scheduled} local reminders scheduled.`,
        );
      }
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
      <Text
        className="mb-4"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.85,
        }}
      >
        Neutral reminders only. Notification text never includes journal entries,
        mood check-ins, or chat contents.
      </Text>

      {TOGGLES.map((item) => {
        const on = prefs[item.key];
        return (
          <Pressable
            key={item.key}
            onPress={() => toggle(item.key)}
            accessibilityRole="switch"
            accessibilityState={{ checked: on }}
            accessibilityLabel={item.label}
            className="mb-3 rounded-3xl px-4 py-3.5"
            style={{ backgroundColor: on ? colors.dreamLavender : colors.softSand }}
          >
            <Text
              style={{
                color: on ? colors.warmIvory : colors.deepCharcoalPlum,
                fontFamily: fonts.bodySemibold,
                fontSize: 15,
              }}
            >
              {item.label} · {on ? "On" : "Off"}
            </Text>
            <Text
              className="mt-1"
              style={{
                color: on ? colors.warmIvory : colors.deepCharcoalPlum,
                fontFamily: fonts.body,
                fontSize: 12,
                opacity: 0.85,
              }}
            >
              {item.hint}
            </Text>
          </Pressable>
        );
      })}

      <Button title="Save & sync schedules" onPress={onSave} loading={saving} />
    </Screen>
  );
}
