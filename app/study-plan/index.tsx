import { Button, Screen, TextField } from "@/components/ui";
import { EmptyState, LoadingBlock } from "@/components/ui/StateViews";
import {
  approveStudyPlan,
  generateStudyPlan,
  type StudyPlanDraft,
} from "@/features/studyPlan/api";
import { colors, fonts } from "@/theme";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function StudyPlanScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [goal, setGoal] = useState("Prepare for next week's classes");
  const [days, setDays] = useState("3");
  const [draft, setDraft] = useState<StudyPlanDraft | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [busy, setBusy] = useState<"generate" | "approve" | null>(null);

  async function onGenerate() {
    setBusy("generate");
    setWarning(null);
    try {
      const result = await generateStudyPlan({
        goal,
        days: Math.min(Math.max(Number(days) || 3, 1), 14),
      });
      setDraft(result.draft);
      setWarning(result.warning ?? null);
    } catch (error) {
      Alert.alert(
        "Could not generate",
        error instanceof Error
          ? error.message
          : "The AI study planner is unavailable. Check the FastAPI configuration and try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function onApprove() {
    if (!draft) return;
    setBusy("approve");
    try {
      const result = await approveStudyPlan(draft);
      await queryClient.invalidateQueries({ queryKey: ["tasks"] });
      Alert.alert(
        "Plan approved",
        `Created ${result.created_count} task(s) in your planner.`,
        [{ text: "Open planner", onPress: () => router.push("/(tabs)/planner") }],
      );
      setDraft(null);
    } catch (error) {
      Alert.alert(
        "Could not create tasks",
        error instanceof Error ? error.message : "Try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <Screen scroll>
      <Text
        className="mb-4"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.85,
        }}
      >
        Generate a draft, review every session, then Approve to create personal
        tasks. Nothing is auto-created without your say-so.
      </Text>

      <TextField label="Goal" value={goal} onChangeText={setGoal} />
      <TextField
        label="Days"
        value={days}
        onChangeText={setDays}
        keyboardType="number-pad"
      />
      <Button
        title="Generate draft"
        onPress={onGenerate}
        loading={busy === "generate"}
        disabled={busy !== null}
      />

      {busy === "generate" ? <LoadingBlock label="Drafting plan…" /> : null}

      {warning ? (
        <Text
          className="mt-3"
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.body,
            fontSize: 13,
          }}
        >
          {warning}
        </Text>
      ) : null}

      {draft ? (
        <View
          className="mt-5 rounded-3xl p-4"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.bodySemibold,
              fontSize: 17,
            }}
          >
            {draft.title}
          </Text>
          <Text
            className="mt-2 mb-3"
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 14,
              lineHeight: 21,
            }}
          >
            {draft.summary}
          </Text>
          {draft.tasks.map((task, index) => (
            <View
              key={`${task.title}-${index}`}
              className="mb-2 rounded-2xl px-3 py-2"
              style={{ backgroundColor: colors.warmIvory }}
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
                ~{task.estimated_minutes} min
                {task.notes ? ` · ${task.notes}` : ""}
              </Text>
            </View>
          ))}
          <View className="mt-3 gap-2">
            <Button
              title="Approve → create tasks"
              onPress={onApprove}
              loading={busy === "approve"}
            />
            <Button
              title="Reject draft"
              variant="ghost"
              onPress={() => setDraft(null)}
              disabled={busy !== null}
            />
          </View>
        </View>
      ) : (
        <View className="mt-5">
          <EmptyState
            title="No draft yet"
            body="Describe a goal and generate a plan you can edit by rejecting and trying again."
          />
        </View>
      )}
    </Screen>
  );
}
