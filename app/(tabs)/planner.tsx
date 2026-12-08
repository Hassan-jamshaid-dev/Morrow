import { Button, EmptyState, LoadingBlock, Screen } from "@/components/ui";
import { TaskRow } from "@/features/planner/components/TaskRow";
import {
  useOpenTasks,
  usePlannerMutations,
  useSubjects,
} from "@/features/planner/hooks";
import { colors, fonts } from "@/theme";
import { Link, useRouter } from "expo-router";
import { Text, View } from "react-native";

export default function PlannerScreen() {
  const router = useRouter();
  const { data: tasks = [], isLoading } = useOpenTasks();
  const { data: subjects = [] } = useSubjects();
  const { completeTask, reopenTask } = usePlannerMutations();

  return (
    <Screen scroll tone="night">
      <Text
        className="mb-1 mt-4"
        style={{
          color: colors.hudMuted,
          fontFamily: fonts.bodySemibold,
          fontSize: 13,
          letterSpacing: 1.2,
          textTransform: "uppercase",
        }}
      >
        Planner
      </Text>
      <Text
        className="mb-5"
        style={{
          color: colors.hudText,
          fontFamily: fonts.brand,
          fontSize: 34,
        }}
      >
        Today’s path
      </Text>

      <View className="mb-5 flex-row flex-wrap gap-2">
        <View className="min-w-[48%] flex-1">
          <Button
            title="New task"
            onPress={() => router.push("/planner/task-new")}
          />
        </View>
        <View className="min-w-[48%] flex-1">
          <Button
            title="Calendar"
            variant="secondary"
            onPress={() => router.push("/planner/calendar")}
          />
        </View>
      </View>

      <View className="mb-3 flex-row flex-wrap gap-2">
        <Link href="/planner/subjects" asChild>
          <Button title="Subjects" variant="ghost" />
        </Link>
        <Link href="/habits" asChild>
          <Button title="Habits" variant="ghost" />
        </Link>
        <Link href="/focus" asChild>
          <Button title="Focus" variant="warm" />
        </Link>
        <Link href="/goals" asChild>
          <Button title="Goals" variant="ghost" />
        </Link>
        <Link href="/study-plan" asChild>
          <Button title="Study plan" variant="ghost" />
        </Link>
        <Link href="/groups" asChild>
          <Button title="Groups" variant="ghost" />
        </Link>
        <Link href="/challenges" asChild>
          <Button title="Challenges" variant="ghost" />
        </Link>
      </View>

      <View
        className="mb-4 rounded-3xl p-4"
        style={{
          backgroundColor: colors.nightGlass,
          borderWidth: 1,
          borderColor: colors.nightBorder,
        }}
      >
        <Text
          style={{
            color: colors.hudMuted,
            fontFamily: fonts.bodyMedium,
            fontSize: 14,
          }}
        >
          {subjects.length} subject{subjects.length === 1 ? "" : "s"} ·{" "}
          {tasks.length} open task{tasks.length === 1 ? "" : "s"}
        </Text>
      </View>

      <Text
        className="mb-3"
        style={{
          color: colors.hudText,
          fontFamily: fonts.heading,
          fontSize: 20,
        }}
      >
        Open assignments
      </Text>

      {isLoading ? (
        <LoadingBlock label="Gathering your path…" withOwl />
      ) : tasks.length === 0 ? (
        <EmptyState
          title="A clear path"
          body="Nothing open yet. Add a subject, then create your first assignment when you're ready."
          actionLabel="New task"
          onAction={() => router.push("/planner/task-new")}
          owlState="happy"
        />
      ) : (
        tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            onPress={() => router.push(`/planner/task/${task.id}`)}
            onToggleComplete={() => {
              if (task.status === "completed") {
                reopenTask.mutate(task.id);
              } else {
                completeTask.mutate(task.id);
              }
            }}
          />
        ))
      )}
    </Screen>
  );
}
