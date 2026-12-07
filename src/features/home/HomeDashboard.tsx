import { Button, PressableScale, SectionHeader, SoftCard } from "@/components/ui";
import { useChallenges } from "@/features/challenges/hooks";
import { useHabitCompletions, useHabits } from "@/features/habits/hooks";
import { pickNextAction } from "@/features/home/nextAction";
import { addDays } from "@/features/planner/dates";
import { useOpenTasks, useTasksForRange } from "@/features/planner/hooks";
import { colors, fonts, radii } from "@/theme";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Text, View } from "react-native";

export function HomeDashboard() {
  const router = useRouter();
  const today = useMemo(() => new Date(), []);
  const { data: todayTasks = [] } = useTasksForRange(today, "day");
  const { data: openTasks = [] } = useOpenTasks();
  const { data: habits = [] } = useHabits();
  const { data: completions = [] } = useHabitCompletions();
  const { rows: challengeRows } = useChallenges();

  const todayKey = today.toISOString().slice(0, 10);
  const openToday = todayTasks.filter((t) => t.status === "open").slice(0, 4);
  const upcoming = openTasks
    .filter((t) => {
      if (!t.due_at) return false;
      const due = new Date(t.due_at);
      return due > addDays(today, 0) && due <= addDays(today, 7);
    })
    .filter((t) => !openToday.some((o) => o.id === t.id))
    .slice(0, 3);

  const doneTodayIds = new Set(
    completions
      .filter((c) => c.completion_date === todayKey)
      .map((c) => c.habit_id),
  );
  const habitsDue = habits.filter((h) => !h.is_paused && !doneTodayIds.has(h.id));
  const habitsDoneToday = habits.filter((h) => doneTodayIds.has(h.id)).length;

  const activeChallenge = challengeRows.find(
    (row) =>
      (row.challenge.cadence === "daily" || row.challenge.cadence === "weekly") &&
      !row.completedAt,
  );

  const next = pickNextAction({
    openTasksToday: openToday,
    upcoming,
    habitsDue,
    habitsDoneToday,
    activeChallenge,
  });

  return (
    <View style={{ marginBottom: 20 }}>
      <SoftCard tone="lavender" elevated style={{ marginBottom: 16, backgroundColor: colors.dreamLavender }}>
        <Text
          style={{
            color: colors.warmIvory,
            fontFamily: fonts.bodySemibold,
            fontSize: 12,
            letterSpacing: 1,
            textTransform: "uppercase",
          }}
        >
          Next
        </Text>
        <Text
          style={{
            marginTop: 4,
            color: colors.warmIvory,
            fontFamily: fonts.heading,
            fontSize: 20,
          }}
        >
          {next.title}
        </Text>
        <Text
          style={{
            marginTop: 4,
            marginBottom: 12,
            color: colors.warmIvory,
            fontFamily: fonts.body,
            fontSize: 14,
            lineHeight: 20,
            opacity: 0.92,
          }}
        >
          {next.body}
        </Text>
        <Button
          title={next.cta}
          variant="secondary"
          onPress={() => router.push(next.href as never)}
        />
      </SoftCard>

      <SectionHeader
        title="Today’s tasks"
        actionLabel="Planner ›"
        onAction={() => router.push("/(tabs)/planner")}
      />
      <SoftCard style={{ marginBottom: 16 }}>
        {openToday.length === 0 ? (
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 14,
              opacity: 0.8,
            }}
          >
            No open tasks due today. A clear board is fine.
          </Text>
        ) : (
          openToday.map((task) => (
            <PressableScale
              key={task.id}
              onPress={() => router.push(`/planner/task/${task.id}`)}
              accessibilityLabel={`Open ${task.title}`}
              scaleTo={0.98}
              style={{
                marginBottom: 8,
                borderRadius: radii.md,
                paddingVertical: 6,
              }}
            >
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodyMedium,
                  fontSize: 15,
                }}
              >
                {task.title}
              </Text>
            </PressableScale>
          ))
        )}
      </SoftCard>

      <SectionHeader
        title="Upcoming"
        actionLabel="Calendar ›"
        onAction={() => router.push("/planner/calendar")}
      />
      <SoftCard style={{ marginBottom: 16 }}>
        {upcoming.length === 0 ? (
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 14,
              opacity: 0.8,
            }}
          >
            Nothing else due this week.
          </Text>
        ) : (
          upcoming.map((task) => (
            <PressableScale
              key={task.id}
              onPress={() => router.push(`/planner/task/${task.id}`)}
              scaleTo={0.98}
              style={{ marginBottom: 8 }}
            >
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodyMedium,
                  fontSize: 14,
                }}
              >
                {task.title}
              </Text>
              <Text
                style={{
                  color: colors.mistyBlue,
                  fontFamily: fonts.body,
                  fontSize: 12,
                }}
              >
                {task.due_at
                  ? new Date(task.due_at).toLocaleDateString()
                  : "Sometime"}
              </Text>
            </PressableScale>
          ))
        )}
      </SoftCard>

      <SectionHeader
        title="Habits"
        actionLabel="All ›"
        onAction={() => router.push("/habits")}
      />
      <SoftCard style={{ marginBottom: 16 }}>
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 14,
            lineHeight: 20,
          }}
        >
          {habits.length === 0
            ? "No habits yet — add one when it feels right."
            : `${habitsDoneToday} checked in today · ${habitsDue.length} still open`}
        </Text>
        {habits.slice(0, 3).map((habit) => (
          <Text
            key={habit.id}
            style={{
              marginTop: 8,
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.bodyMedium,
              fontSize: 13,
            }}
          >
            {doneTodayIds.has(habit.id) ? "✓ " : "· "}
            {habit.title}
          </Text>
        ))}
      </SoftCard>

      <SectionHeader
        title="Challenge"
        actionLabel="More ›"
        onAction={() => router.push("/challenges")}
      />
      <SoftCard>
        {activeChallenge ? (
          <>
            <Text
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.bodySemibold,
                fontSize: 15,
              }}
            >
              {activeChallenge.challenge.title}
            </Text>
            <Text
              style={{
                marginTop: 4,
                color: colors.mistyBlue,
                fontFamily: fonts.body,
                fontSize: 13,
              }}
            >
              {activeChallenge.progress} / {activeChallenge.challenge.target_count}{" "}
              · {activeChallenge.challenge.cadence.replace("_", " ")}
            </Text>
          </>
        ) : (
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 14,
              opacity: 0.8,
            }}
          >
            No active soft challenge right now.
          </Text>
        )}
      </SoftCard>
    </View>
  );
}
