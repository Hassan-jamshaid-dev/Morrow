import { Button, Chip, Screen, TextField } from "@/components/ui";
import {
  useActiveFocusSession,
  useFocusMutations,
} from "@/features/focus/hooks";
import { useSubjects } from "@/features/planner/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";

const PRESETS = [
  { label: "25 min", seconds: 25 * 60 },
  { label: "45 min", seconds: 45 * 60 },
  { label: "60 min", seconds: 60 * 60 },
];

export default function FocusHomeScreen() {
  const router = useRouter();
  const { data: active } = useActiveFocusSession();
  const { data: subjects = [] } = useSubjects();
  const { start } = useFocusMutations();

  const [plannedSeconds, setPlannedSeconds] = useState(25 * 60);
  const [customMinutes, setCustomMinutes] = useState("30");
  const [subjectId, setSubjectId] = useState<string | null>(null);
  const [isBreak, setIsBreak] = useState(false);

  useEffect(() => {
    if (active) {
      router.replace("/focus/active");
    }
  }, [active, router]);

  async function handleStart() {
    const seconds = isBreak
      ? 5 * 60
      : plannedSeconds === -1
        ? Math.max(1, Number(customMinutes) || 25) * 60
        : plannedSeconds;

    try {
      await start.mutateAsync({
        plannedSeconds: seconds,
        subjectId: isBreak ? null : subjectId,
        idempotencyKey: `focus-start:${Date.now()}`,
      });
      router.push("/focus/active");
    } catch (error) {
      Alert.alert(
        "Could not start",
        error instanceof Error ? error.message : "Try again.",
      );
    }
  }

  return (
    <Screen scroll>
      <Text
        className="mb-4"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 15,
          lineHeight: 22,
          opacity: 0.85,
        }}
      >
        Server clocks the session. Ending early still grants partial credit —
        never a penalty. Restarting reconciles an active session.
      </Text>

      <View className="mb-4 flex-row flex-wrap">
        <Chip
          label="Focus"
          selected={!isBreak}
          onPress={() => setIsBreak(false)}
        />
        <Chip
          label="Break (5 min)"
          selected={isBreak}
          onPress={() => setIsBreak(true)}
        />
      </View>

      {!isBreak ? (
        <>
          <Text
            className="mb-2"
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.bodyMedium,
              fontSize: 14,
            }}
          >
            Duration
          </Text>
          <View className="mb-3 flex-row flex-wrap">
            {PRESETS.map((p) => (
              <Chip
                key={p.label}
                label={p.label}
                selected={plannedSeconds === p.seconds}
                onPress={() => setPlannedSeconds(p.seconds)}
              />
            ))}
            <Chip
              label="Custom"
              selected={plannedSeconds === -1}
              onPress={() => setPlannedSeconds(-1)}
            />
          </View>
          {plannedSeconds === -1 ? (
            <TextField
              label="Custom minutes"
              value={customMinutes}
              onChangeText={setCustomMinutes}
              keyboardType="number-pad"
            />
          ) : null}

          <Text
            className="mb-2"
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.bodyMedium,
              fontSize: 14,
            }}
          >
            Subject (optional)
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
        </>
      ) : null}

      <Button
        title={isBreak ? "Start break" : "Start focus"}
        onPress={handleStart}
        loading={start.isPending}
      />

      <View className="mt-4">
        <Button
          title="History"
          variant="ghost"
          onPress={() => router.push("/focus/history")}
        />
      </View>
    </Screen>
  );
}
