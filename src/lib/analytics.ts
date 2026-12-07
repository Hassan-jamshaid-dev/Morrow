/**
 * Privacy-conscious analytics hooks.
 * Never attach journal text, mood values, or private message content.
 */

type AnalyticsPayload = Record<string, string | number | boolean | undefined>;

const SENSITIVE_KEYS = /journal|mood|wellbeing|message|body|reflection|memory/i;

export function trackEvent(name: string, payload: AnalyticsPayload = {}) {
  const safe: AnalyticsPayload = {};
  for (const [key, value] of Object.entries(payload)) {
    if (SENSITIVE_KEYS.test(key)) continue;
    if (typeof value === "string" && value.length > 80) continue;
    safe[key] = value;
  }

  if (__DEV__) {
    console.log(`[analytics] ${name}`, safe);
  }

  // Hook point for a future provider (Segment, PostHog, etc.)
  // Providers must receive only the scrubbed payload.
}

export const AnalyticsEvents = {
  onboardingComplete: () => trackEvent("onboarding_complete"),
  firstHabit: () => trackEvent("first_habit_complete"),
  firstFocus: () => trackEvent("first_focus_complete"),
  firstChat: () => trackEvent("first_chat_sent"),
  accountExport: () => trackEvent("account_export"),
  accountDeleteRequested: () => trackEvent("account_delete_requested"),
} as const;
