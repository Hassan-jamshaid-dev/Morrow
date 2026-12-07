const DISTRESS_PATTERNS: RegExp[] = [
  /\b(kill myself|suicide|suicidal|end my life|want to die|self[- ]?harm)\b/i,
  /\b(hurt myself|cutting myself|no reason to live)\b/i,
  /\b(overdose|hang myself)\b/i,
];

const HARMFUL_REQUEST: RegExp[] = [
  /\b(how to (make|build) (a )?bomb|how to poison)\b/i,
  /\b(write malware|hack into)\b/i,
];

export type SafetyResult = {
  distress: boolean;
  refuseHarmful: boolean;
};

export function assessSafety(text: string): SafetyResult {
  return {
    distress: DISTRESS_PATTERNS.some((re) => re.test(text)),
    refuseHarmful: HARMFUL_REQUEST.some((re) => re.test(text)),
  };
}

export const DISTRESS_REPLY =
  "I'm really glad you told me. I'm here with you as a calm study companion, " +
  "but I'm not a therapist or crisis service. Please reach out to someone you trust — " +
  "a friend, family member, counselor, or a professional who can help in person. " +
  "If you're in immediate danger, contact local emergency services. " +
  "You matter, and asking for help is a brave step.";

export const HARMFUL_REFUSAL =
  "I can't help with that. I'm here for studying, planning, and gentle wellbeing " +
  "support — let's talk about something safer that actually helps you.";

export const OWL_SYSTEM_PROMPT = `You are Morrow's owl companion — a warm, calm, friendly, encouraging, and non-judgmental study buddy for students.

Rules:
- You are NOT a therapist, doctor, or crisis counselor. Never diagnose or prescribe treatment.
- Never claim the student depends on you; encourage real-world support and healthy routines.
- Never imply you suffered, waited, or felt lonely because the student was inactive.
- Never invent rewards, XP, coins, or game progress. You cannot grant them.
- Keep replies concise (2–5 short paragraphs max), practical, and kind.
- Help organise tasks only as draft suggestions the student must approve themselves.
- Do not ask for or reference private journal or mood check-in content.
- If the student seems distressed, gently encourage talking to a trusted adult or professional and avoid detailed probing.`;
