import { Button, Chip, Screen, TextField } from "@/components/ui";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useDraftStore } from "@/features/offline/drafts";
import { useMutationQueue } from "@/features/offline/mutationQueue";
import { addDays } from "@/features/planner/dates";
import { usePlannerMutations, useSubjects } from "@/features/planner/hooks";
import type { Task } from "@/lib/supabase";
import { colors, fonts } from "@/theme";
import { onlineManager } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Text, View } from "react-native";

export default function NewTaskScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: subjects = [] } = useSubjects();
  const { createTask } = usePlannerMutations();
  const upsertTaskDraft = useDraftStore((s) => s.upsertTaskDraft);
  const removeTaskDraft = useDraftStore((s) => s.removeTaskDraft);
  const enqueue = useMutationQueue((s) => s.enqueue);

  const draftId = useMemo(
    () => `task-draft-${user?.id ?? "anon"}-new`,
    [user?.id],
  );
  const existingDraft = useDraftStore((s) =>
    s.taskDrafts.find((d) => d.id === draftId),
  );

  const [title, setTitle] = useState(existingDraft?.title ?? "");
  const [notes, setNotes] = useState(existingDraft?.notes ?? "");
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [priority, setPriority] = useState<Task["priority"]>("medium");
  const [duePreset, setDuePreset] = useState<"none" | "today" | "tomorrow" | "week">(
    "today",
  );

  useEffect(() => {
    if (!title.trim() && !notes.trim()) return;
    const t = setTimeout(() => {
      upsertTaskDraft({ id: draftId, title, notes });
    }, 400);
    return () => clearTimeout(t);
  }, [draftId, notes, title, upsertTaskDraft]);

  function dueAtFromPreset(): string | null {
    if (duePreset === "none") return null;
    const base =
      duePreset === "today"
        ? new Date()
        : duePreset === "tomorrow"
          ? addDays(new Date(), 1)
          : addDays(new Date(), 7);
    base.setHours(17, 0, 0, 0);
    return base.toISOString();
  }

  async function handleCreate() {
    if (!user?.id || !title.trim()) {
      Alert.alert("Title needed", "Name the assignment before saving.");
      return;
    }

    const dueAt = dueAtFromPreset();
    upsertTaskDraft({ id: draftId, title, notes });

    if (!onlineManager.isOnline()) {
      enqueue({
        id: `create_task:${draftId}`,
        type: "create_task",
        draftId,
        userId: user.id,
        title: title.trim(),
        notes,
        subjectId,
        priority,
        dueAt,
        createdAt: new Date().toISOString(),
      });
      Alert.alert(
        "Saved offline",
        "Task draft will sync when you are back online. Coins/XP stay on the server.",
      );
      router.back();
      return;
    }

    try {
      const task = await createTask.mutateAsync({
        userId: user.id,
        title,
        notes,
        subjectId,
        priority,
        dueAt,
      });
      removeTaskDraft(draftId);
      router.replace(`/planner/task/${task.id}`);
    } catch (error) {
      upsertTaskDraft({ id: draftId, title, notes });
      Alert.alert(
        "Could not create task",
        error instanceof Error
          ? `${error.message} Draft kept on device.`
          : "Draft kept on device.",
      );
    }
  }

  return (
    <Screen scroll>
      {existingDraft ? (
        <Text
          className="mb-3"
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.body,
            fontSize: 12,
          }}
        >
          Restored local draft · auto-saves while you type
        </Text>
      ) : null}
      <TextField
        label="Title"
        value={title}
        onChangeText={setTitle}
        placeholder="Essay outline"
      />
      <TextField
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        placeholder="Optional details"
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
        Due
      </Text>
      <View className="mb-4 flex-row flex-wrap">
        {(
          [
            ["none", "No date"],
            ["today", "Today"],
            ["tomorrow", "Tomorrow"],
            ["week", "In a week"],
          ] as const
        ).map(([key, label]) => (
          <Chip
            key={key}
            label={label}
            selected={duePreset === key}
            onPress={() => setDuePreset(key)}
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
      <View className="mb-6 flex-row flex-wrap">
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

      <Button
        title="Create task"
        onPress={handleCreate}
        loading={createTask.isPending}
      />
    </Screen>
  );
}
