export type Exercise = {
  id: string;
  title: string;
  durationLabel: string;
  steps: string[];
};

export const GROUNDING_EXERCISES: Exercise[] = [
  {
    id: "box-breath",
    title: "Box breathing",
    durationLabel: "~2 min",
    steps: [
      "Inhale gently through your nose for 4 counts.",
      "Hold for 4 counts.",
      "Exhale slowly for 4 counts.",
      "Hold empty for 4 counts.",
      "Repeat 4 cycles. No rush.",
    ],
  },
  {
    id: "5-4-3-2-1",
    title: "5-4-3-2-1 grounding",
    durationLabel: "~3 min",
    steps: [
      "Name 5 things you can see.",
      "Name 4 things you can feel (fabric, chair, air).",
      "Name 3 things you can hear.",
      "Name 2 things you can smell (or like the smell of).",
      "Name 1 thing you can taste or a sip of water.",
    ],
  },
  {
    id: "soft-reset",
    title: "Soft body reset",
    durationLabel: "~1 min",
    steps: [
      "Unclench your jaw and drop your shoulders.",
      "Place both feet flat on the floor.",
      "Take three slower breaths than usual.",
      "Stretch your fingers open, then relax.",
    ],
  },
];
