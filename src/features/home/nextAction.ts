import type { Challenge, Habit, Task } from "@/lib/supabase";

export type NextAction = {
  title: string;
  body: string;
  href: string;
  cta: string;
};

type Input = {
  openTasksToday: Task[];
  upcoming: Task[];
  habitsDue: Habit[];
  habitsDoneToday: number;
  activeChallenge?: {
    challenge: Challenge;
    progress: number;
    completedAt: string | null;
  };
};

/** Pick one calm primary action — never guilt-framed. */
export function pickNextAction(input: Input): NextAction {
  const open = input.openTasksToday[0];
  if (open) {
    return {
      title: "A task for today",
      body: open.title,
      href: `/planner/task/${open.id}`,
      cta: "Open task",
    };
  }

  const habit = input.habitsDue[0];
  if (habit && input.habitsDoneToday === 0) {
    return {
      title: "A gentle habit nudge",
      body: habit.title,
      href: "/habits",
      cta: "View habits",
    };
  }

  const upcoming = input.upcoming[0];
  if (upcoming) {
    return {
      title: "Coming up",
      body: upcoming.title,
      href: `/planner/task/${upcoming.id}`,
      cta: "Preview",
    };
  }

  if (input.activeChallenge && !input.activeChallenge.completedAt) {
    return {
      title: "Soft challenge",
      body: input.activeChallenge.challenge.title,
      href: "/challenges",
      cta: "See challenge",
    };
  }

  return {
    title: "A quiet moment",
    body: "Nothing urgent — take a focus block or visit your companion when you like.",
    href: "/focus",
    cta: "Start focus",
  };
}
