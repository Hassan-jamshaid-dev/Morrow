import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  NOTIFICATION_COPY,
  type NotificationPreferences,
} from "./types";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export function parseNotificationPreferences(
  raw: unknown,
): NotificationPreferences {
  const base = { ...DEFAULT_NOTIFICATION_PREFERENCES };
  if (!raw || typeof raw !== "object") return base;
  return { ...base, ...(raw as Partial<NotificationPreferences>) };
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export async function cancelMorrowNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/** Schedule local reminders from preferences. Neutral copy only. */
export async function syncScheduledNotifications(
  prefs: NotificationPreferences,
) {
  await cancelMorrowNotifications();

  if (!(await ensureNotificationPermissions())) {
    return { scheduled: 0, permissionDenied: true as const };
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("morrow-reminders", {
      name: "Morrow reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  let scheduled = 0;
  const channelId = "morrow-reminders";

  async function daily(
    hour: number,
    minute: number,
    category: keyof typeof NOTIFICATION_COPY,
    enabled: boolean,
  ) {
    if (!enabled || !prefs.reminders) return;
    const copy = NOTIFICATION_COPY[category];
    await Notifications.scheduleNotificationAsync({
      content: {
        title: copy.title,
        body: copy.body,
        data: { category },
        sound: undefined,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId,
      },
    });
    scheduled += 1;
  }

  await daily(9, 0, "habits", prefs.habits);
  await daily(17, 0, "assignments", prefs.assignments);
  await daily(18, 30, "goals", prefs.goals);
  await daily(15, 0, "study", prefs.study);
  await daily(20, 30, "eveningReflection", prefs.eveningReflection);
  await daily(12, 0, "challenges", prefs.challenges);

  return { scheduled, permissionDenied: false as const };
}
