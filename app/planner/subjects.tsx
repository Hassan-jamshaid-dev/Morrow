import { Button, Screen, TextField } from "@/components/ui";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { usePlannerMutations, useSubjects } from "@/features/planner/hooks";
import { colors, fonts } from "@/theme";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

const SUBJECT_COLORS = [
  "#B8A6D9",
  "#8C9FC5",
  "#A9B99A",
  "#D9A77E",
  "#494454",
];

export default function SubjectsScreen() {
  const { user } = useAuth();
  const { data: subjects = [] } = useSubjects();
  const { createSubject, updateSubject } = usePlannerMutations();
  const [name, setName] = useState("");
  const [color, setColor] = useState(SUBJECT_COLORS[0]);

  async function handleCreate() {
    if (!user?.id || !name.trim()) {
      Alert.alert("Name needed", "Give the subject a short name.");
      return;
    }
    try {
      await createSubject.mutateAsync({
        userId: user.id,
        name,
        color,
      });
      setName("");
    } catch (error) {
      Alert.alert(
        "Could not create subject",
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
          opacity: 0.8,
        }}
      >
        Group assignments by class or topic. Colors help the calendar stay calm
        and readable.
      </Text>

      <TextField
        label="Subject name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Biology"
      />

      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 14,
        }}
      >
        Color
      </Text>
      <View className="mb-4 flex-row gap-2">
        {SUBJECT_COLORS.map((c) => (
          <Button
            key={c}
            title={color === c ? "●" : "○"}
            variant={color === c ? "primary" : "ghost"}
            onPress={() => setColor(c)}
            style={{
              backgroundColor: c,
              minWidth: 48,
              paddingHorizontal: 12,
            }}
          />
        ))}
      </View>

      <Button
        title="Add subject"
        onPress={handleCreate}
        loading={createSubject.isPending}
      />

      <Text
        className="mb-3 mt-8"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.heading,
          fontSize: 20,
        }}
      >
        Your subjects
      </Text>

      {subjects.length === 0 ? (
        <Text style={{ fontFamily: fonts.body, color: colors.deepCharcoalPlum }}>
          No subjects yet.
        </Text>
      ) : (
        subjects.map((subject) => (
          <View
            key={subject.id}
            className="mb-3 flex-row items-center justify-between rounded-2xl px-4 py-3"
            style={{ backgroundColor: colors.softSand }}
          >
            <View className="flex-row items-center gap-3">
              <View
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: subject.color }}
              />
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodySemibold,
                  fontSize: 16,
                }}
              >
                {subject.name}
              </Text>
            </View>
            <Button
              title="Archive"
              variant="ghost"
              onPress={() =>
                updateSubject.mutate({
                  id: subject.id,
                  patch: { archived: true },
                })
              }
            />
          </View>
        ))
      )}
    </Screen>
  );
}
