import { Button, Chip, Screen, TextField } from "@/components/ui";
import {
  useHabit,
  useHabitCompletions,
  useHabitMutations,
} from "@/features/habits/hooks";
import type { Habit } from "@/lib/supabase";
import { colors, fonts } from "@/theme";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";

export default function HabitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: habit } = useHabit(id);
  const { data: completions = [] } = useHabitCompletions(id);
  const { updateHabit, deleteHabit } = useHabitMutations();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("general");
  const [difficulty, setDifficulty] =
    useState<Habit["difficulty"]>("medium");
  const [reminderTime, setReminderTime] = useState("");

  useEffect(() => {
    if (!habit) return;
    setTitle(habit.title);
    setCategory(habit.category);
    setDifficulty(habit.difficulty);
    setReminderTime(habit.reminder_time?.slice(0, 5) ?? "");
  }, [habit]);

  if (!habit) {
    return (
      <Screen>
        <Text style={{ fontFamily: fonts.body, color: colors.deepCharcoalPlum }}>
          Loading…
        </Text>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <TextField label="Title" value={title} onChangeText={setTitle} />
      <TextField
        label="Category"
        value={category}
        onChangeText={setCategory}
      />

      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 14,
        }}
      >
        Difficulty
      </Text>
      <View className="mb-4 flex-row flex-wrap">
        {(["easy", "medium", "hard"] as const).map((d) => (
          <Chip
            key={d}
            label={d}
            selected={difficulty === d}
            onPress={() => setDifficulty(d)}
          />
        ))}
      </View>

      <TextField
        label="Reminder time"
        value={reminderTime}
        onChangeText={setReminderTime}
        placeholder="18:00"
      />

      <Button
        title="Save"
        onPress={async () => {
          await updateHabit.mutateAsync({
            id: habit.id,
            patch: {
              title: title.trim(),
              category: category.trim() || "general",
              difficulty,
              reminder_time: reminderTime.trim() || null,
            },
          });
          Alert.alert("Saved");
        }}
      />

      <View className="mt-3">
        <Button
          title={habit.is_paused ? "Resume habit" : "Pause habit"}
          variant="secondary"
          onPress={() =>
            updateHabit.mutate({
              id: habit.id,
              patch: { is_paused: !habit.is_paused },
            })
          }
        />
      </View>

      <Text
        className="mb-3 mt-8"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.heading,
          fontSize: 20,
        }}
      >
        Recent completions
      </Text>
      {completions.length === 0 ? (
        <Text style={{ fontFamily: fonts.body, color: colors.deepCharcoalPlum }}>
          No completions yet.
        </Text>
      ) : (
        completions.slice(0, 10).map((c) => (
          <View
            key={c.id}
            className="mb-2 rounded-2xl px-4 py-3"
            style={{ backgroundColor: colors.softSand }}
          >
            <Text
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.body,
              }}
            >
              {c.completion_date} · +{c.xp_awarded} XP · +{c.coins_awarded} coins
            </Text>
          </View>
        ))
      )}

      <View className="mt-8">
        <Button
          title="Delete habit"
          variant="ghost"
          onPress={() => {
            Alert.alert(
              "Delete habit?",
              "History is kept; the habit is archived.",
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Delete",
                  style: "destructive",
                  onPress: async () => {
                    await deleteHabit.mutateAsync(habit.id);
                    router.back();
                  },
                },
              ],
            );
          }}
        />
      </View>
    </Screen>
  );
}
