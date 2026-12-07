export type NotificationPreferences = {
  reminders: boolean;
  dailyDigest: boolean;
  companionNudges: boolean;
  assignments: boolean;
  habits: boolean;
  goals: boolean;
  study: boolean;
  eveningReflection: boolean;
  challenges: boolean;
};

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  reminders: true,
  dailyDigest: false,
  companionNudges: true,
  assignments: true,
  habits: true,
  goals: true,
  study: false,
  eveningReflection: false,
  challenges: true,
};

export const NOTIFICATION_COPY = {
  assignments: {
    title: "Upcoming assignment",
    body: "A planner item is coming up soon.",
  },
  habits: {
    title: "Habit reminder",
    body: "A gentle nudge for a habit you chose.",
  },
  goals: {
    title: "Goal reminder",
    body: "A soft check-in on a goal you set.",
  },
  study: {
    title: "Study window",
    body: "If it helps, a quiet study block is available.",
  },
  eveningReflection: {
    title: "Evening pause",
    body: "Optional reflection time — only if you want it.",
  },
  challenges: {
    title: "Challenge update",
    body: "Progress is available on an open challenge.",
  },
} as const;
