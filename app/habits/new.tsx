import { Button, Chip, Screen, TextField } from "@/components/ui";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useHabitMutations } from "@/features/habits/hooks";
import type { Habit } from "@/lib/supabase";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

const CATEGORIES = ["general", "study", "health", "mindfulness", "chores"];
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function NewHabitScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { createHabit } = useHabitMutations();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("general");
  const [frequency, setFrequency] =
    useState<Habit["frequency"]>("daily");
  const [difficulty, setDifficulty] =
    useState<Habit["difficulty"]>("medium");
  const [scheduleDays, setScheduleDays] = useState<number[]>([
    0, 1, 2, 3, 4, 5, 6,
  ]);
  const [reminderTime, setReminderTime] = useState("18:00");

  function toggleDay(day: number) {
    setScheduleDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort(),
    );
  }

  async function handleCreate() {
    if (!user?.id || !title.trim()) {
      Alert.alert("Title needed", "Name the habit first.");
      return;
    }
    try {
      const habit = await createHabit.mutateAsync({
        userId: user.id,
        title,
        category,
        frequency,
        scheduleDays:
          frequency === "daily"
            ? [0, 1, 2, 3, 4, 5, 6]
            : frequency === "weekdays"
              ? [1, 2, 3, 4, 5]
              : scheduleDays,
        difficulty,
        reminderTime: reminderTime.trim() || null,
      });
      router.replace(`/habits/${habit.id}`);
    } catch (error) {
      Alert.alert(
        "Could not create habit",
        error instanceof Error ? error.message : "Try again.",
      );
    }
  }

  return (
    <Screen scroll>
      <TextField
        label="Title"
        value={title}
        onChangeText={setTitle}
        placeholder="Read 10 pages"
      />

      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 14,
        }}
      >
        Category
      </Text>
      <View className="mb-4 flex-row flex-wrap">
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c}
            selected={category === c}
            onPress={() => setCategory(c)}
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
        Frequency
      </Text>
      <View className="mb-4 flex-row flex-wrap">
        {(["daily", "weekdays", "weekly", "custom"] as const).map((f) => (
          <Chip
            key={f}
            label={f}
            selected={frequency === f}
            onPress={() => setFrequency(f)}
          />
        ))}
      </View>

      {(frequency === "weekly" || frequency === "custom") && (
        <View className="mb-4 flex-row flex-wrap">
          {DAY_LABELS.map((label, index) => (
            <Chip
              key={label}
              label={label}
              selected={scheduleDays.includes(index)}
              onPress={() => toggleDay(index)}
            />
          ))}
        </View>
      )}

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
        label="Reminder time (HH:MM, optional)"
        value={reminderTime}
        onChangeText={setReminderTime}
        placeholder="18:00"
      />

      <Button
        title="Create habit"
        onPress={handleCreate}
        loading={createHabit.isPending}
      />
    </Screen>
  );
}
