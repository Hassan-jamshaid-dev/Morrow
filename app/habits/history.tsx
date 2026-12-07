import { Screen } from "@/components/ui";
import { useHabitCompletions, useHabits } from "@/features/habits/hooks";
import { colors, fonts } from "@/theme";
import { Text, View } from "react-native";

export default function HabitHistoryScreen() {
  const { data: habits = [] } = useHabits();
  const { data: completions = [] } = useHabitCompletions();

  const titleById = Object.fromEntries(habits.map((h) => [h.id, h.title]));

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
        Pausing a habit never erases this history.
      </Text>

      {completions.length === 0 ? (
        <View
          className="rounded-3xl p-5"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
            }}
          >
            Completions will show up here.
          </Text>
        </View>
      ) : (
        completions.map((c) => (
          <View
            key={c.id}
            className="mb-3 rounded-2xl px-4 py-3"
            style={{ backgroundColor: colors.softSand }}
          >
            <Text
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.bodySemibold,
                fontSize: 16,
              }}
            >
              {titleById[c.habit_id] ?? "Habit"}
            </Text>
            <Text
              className="mt-1"
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.body,
                fontSize: 13,
                opacity: 0.75,
              }}
            >
              {c.completion_date} · +{c.xp_awarded} XP · +{c.coins_awarded} coins
            </Text>
          </View>
        ))
      )}
    </Screen>
  );
}
