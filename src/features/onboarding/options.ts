export const ACADEMIC_GOAL_OPTIONS = [
  "Stay on top of assignments",
  "Improve focus while studying",
  "Build better study habits",
  "Prepare for exams calmly",
  "Balance school and hobbies",
] as const;

export const WELLBEING_GOAL_OPTIONS = [
  "Feel less overwhelmed",
  "Sleep more consistently",
  "Take mindful breaks",
  "Celebrate small wins",
  "Keep a steadier routine",
] as const;

export const ROUTINE_OPTIONS = [
  {
    id: "morning",
    title: "Morning planner",
    description: "Plan the day early and check in later.",
  },
  {
    id: "evening",
    title: "Evening wind-down",
    description: "Review the day and set tomorrow gently.",
  },
  {
    id: "flexible",
    title: "Flexible rhythm",
    description: "Short check-ins whenever you have a moment.",
  },
] as const;
