import { Button, Chip, Screen } from "@/components/ui";
import { TaskRow } from "@/features/planner/components/TaskRow";
import {
  addDays,
  formatShortDate,
  sameDay,
  startOfWeek,
} from "@/features/planner/dates";
import {
  usePlannerMutations,
  useTasksForRange,
} from "@/features/planner/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Text, View } from "react-native";

export default function CalendarScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"day" | "week">("day");
  const [anchor, setAnchor] = useState(() => new Date());
  const { data: tasks = [] } = useTasksForRange(anchor, mode);
  const { completeTask, reopenTask } = usePlannerMutations();

  const weekDays = useMemo(() => {
    const start = startOfWeek(anchor);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [anchor]);

  const visibleTasks =
    mode === "day"
      ? tasks.filter(
          (t) => t.due_at && sameDay(new Date(t.due_at), anchor),
        )
      : tasks;

  return (
    <Screen scroll>
      <View className="mb-4 flex-row gap-2">
        <Chip
          label="Day"
          selected={mode === "day"}
          onPress={() => setMode("day")}
        />
        <Chip
          label="Week"
          selected={mode === "week"}
          onPress={() => setMode("week")}
        />
      </View>

      <View className="mb-4 flex-row items-center justify-between">
        <Button
          title="Prev"
          variant="ghost"
          onPress={() =>
            setAnchor((d) => addDays(d, mode === "day" ? -1 : -7))
          }
        />
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.heading,
            fontSize: 18,
          }}
        >
          {mode === "day"
            ? formatShortDate(anchor)
            : `${formatShortDate(weekDays[0])} – ${formatShortDate(weekDays[6])}`}
        </Text>
        <Button
          title="Next"
          variant="ghost"
          onPress={() =>
            setAnchor((d) => addDays(d, mode === "day" ? 1 : 7))
          }
        />
      </View>

      {mode === "week" ? (
        <View className="mb-4 flex-row flex-wrap">
          {weekDays.map((day) => {
            const count = tasks.filter(
              (t) => t.due_at && sameDay(new Date(t.due_at), day),
            ).length;
            const selected = sameDay(day, anchor);
            return (
              <Chip
                key={day.toISOString()}
                label={`${day.toLocaleDateString(undefined, { weekday: "short" })} ${day.getDate()}${count ? ` · ${count}` : ""}`}
                selected={selected}
                onPress={() => {
                  setAnchor(day);
                  setMode("day");
                }}
              />
            );
          })}
        </View>
      ) : null}

      <Text
        className="mb-3"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.heading,
          fontSize: 20,
        }}
      >
        Due {mode === "day" ? "this day" : "this week"}
      </Text>

      {visibleTasks.length === 0 ? (
        <View
          className="rounded-3xl p-5"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 15,
            }}
          >
            No due dates in this range. Reschedule a task onto the calendar from
            its detail screen.
          </Text>
        </View>
      ) : (
        visibleTasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            onPress={() => router.push(`/planner/task/${task.id}`)}
            onToggleComplete={() => {
              if (task.status === "completed") reopenTask.mutate(task.id);
              else completeTask.mutate(task.id);
            }}
          />
        ))
      )}
    </Screen>
  );
}
