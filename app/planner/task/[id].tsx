import { Button, Chip, Screen, TextField } from "@/components/ui";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { addDays, formatShortDate } from "@/features/planner/dates";
import {
  usePlannerMutations,
  useSubtasks,
  useSubjects,
  useTask,
} from "@/features/planner/hooks";
import type { Task } from "@/lib/supabase";
import { colors, fonts } from "@/theme";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: task } = useTask(id);
  const { data: subtasks = [] } = useSubtasks(id);
  const { data: subjects = [] } = useSubjects();
  const mutations = usePlannerMutations();

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [subtaskTitle, setSubtaskTitle] = useState("");

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setNotes(task.notes ?? "");
    setPriority(task.priority);
    setSubjectId(task.subject_id);
  }, [task]);

  if (!task) {
    return (
      <Screen>
        <Text style={{ fontFamily: fonts.body, color: colors.deepCharcoalPlum }}>
          Loading task…
        </Text>
      </Screen>
    );
  }

  const current = task;

  async function save() {
    try {
      await mutations.updateTask.mutateAsync({
        id: current.id,
        patch: {
          title: title.trim(),
          notes: notes.trim() || null,
          priority,
          subject_id: subjectId,
        },
      });
      Alert.alert("Saved", "Task updated.");
    } catch (error) {
      Alert.alert(
        "Could not save",
        error instanceof Error ? error.message : "Try again.",
      );
    }
  }

  return (
    <Screen scroll>
      <TextField label="Title" value={title} onChangeText={setTitle} />
      <TextField
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        multiline
      />

      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 14,
        }}
      >
        Priority
      </Text>
      <View className="mb-4 flex-row flex-wrap">
        {(["low", "medium", "high"] as const).map((p) => (
          <Chip
            key={p}
            label={p}
            selected={priority === p}
            onPress={() => setPriority(p)}
          />
        ))}
      </View>

      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 14,
        }}
      >
        Subject
      </Text>
      <View className="mb-4 flex-row flex-wrap">
        <Chip
          label="None"
          selected={subjectId === null}
          onPress={() => setSubjectId(null)}
        />
        {subjects.map((s) => (
          <Chip
            key={s.id}
            label={s.name}
            selected={subjectId === s.id}
            onPress={() => setSubjectId(s.id)}
          />
        ))}
      </View>

      <View
        className="mb-4 rounded-2xl p-4"
        style={{ backgroundColor: colors.softSand }}
      >
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 14,
          }}
        >
          Due:{" "}
          {current.due_at
            ? formatShortDate(new Date(current.due_at))
            : "Not scheduled"}
        </Text>
      </View>

      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.heading,
          fontSize: 18,
        }}
      >
        Reschedule
      </Text>
      <View className="mb-4 flex-row flex-wrap gap-2">
        <Button
          title="Today"
          variant="ghost"
          onPress={() => {
            const d = new Date();
            d.setHours(17, 0, 0, 0);
            mutations.rescheduleTask.mutate({
              id: current.id,
              dueAt: d.toISOString(),
            });
          }}
        />
        <Button
          title="Tomorrow"
          variant="ghost"
          onPress={() => {
            const d = addDays(new Date(), 1);
            d.setHours(17, 0, 0, 0);
            mutations.rescheduleTask.mutate({
              id: current.id,
              dueAt: d.toISOString(),
            });
          }}
        />
        <Button
          title="Clear date"
          variant="ghost"
          onPress={() =>
            mutations.rescheduleTask.mutate({ id: current.id, dueAt: null })
          }
        />
      </View>

      <Button title="Save changes" onPress={save} />

      <View className="mt-3">
        {current.status === "completed" ? (
          <Button
            title="Reopen"
            variant="secondary"
            onPress={() => mutations.reopenTask.mutate(current.id)}
          />
        ) : (
          <Button
            title="Mark complete"
            variant="secondary"
            onPress={() => mutations.completeTask.mutate(current.id)}
          />
        )}
      </View>

      <Text
        className="mb-3 mt-8"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.heading,
          fontSize: 20,
        }}
      >
        Subtasks
      </Text>

      {subtasks.map((sub) => (
        <Pressable
          key={sub.id}
          onPress={() =>
            mutations.toggleSubtask.mutate({
              id: sub.id,
              isCompleted: !sub.is_completed,
            })
          }
          className="mb-2 flex-row items-center rounded-2xl px-4 py-3"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text style={{ marginRight: 10 }}>
            {sub.is_completed ? "✓" : "○"}
          </Text>
          <Text
            style={{
              flex: 1,
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              textDecorationLine: sub.is_completed ? "line-through" : "none",
            }}
          >
            {sub.title}
          </Text>
        </Pressable>
      ))}

      <TextField
        label="Add subtask"
        value={subtaskTitle}
        onChangeText={setSubtaskTitle}
        placeholder="Break it down"
      />
      <Button
        title="Add subtask"
        variant="ghost"
        onPress={async () => {
          if (!user?.id || !subtaskTitle.trim()) return;
          await mutations.createSubtask.mutateAsync({
            userId: user.id,
            taskId: current.id,
            title: subtaskTitle,
            sortOrder: subtasks.length,
          });
          setSubtaskTitle("");
        }}
      />

      <View className="mt-8">
        <Button
          title="Delete task"
          variant="ghost"
          onPress={() => {
            Alert.alert("Delete task?", "This cannot be undone.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: async () => {
                  await mutations.deleteTask.mutateAsync(current.id);
                  router.back();
                },
              },
            ]);
          }}
        />
      </View>
    </Screen>
  );
}
