import { Button, EmptyState, LoadingBlock, Screen } from "@/components/ui";
import { toISODate } from "@/features/planner/dates";
import {
  useHabitCompletions,
  useHabitMutations,
  useHabits,
} from "@/features/habits/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";

export default function HabitsScreen() {
  const router = useRouter();
  const { data: habits = [], isLoading } = useHabits();
  const { data: completions = [] } = useHabitCompletions();
  const { completeHabit } = useHabitMutations();
  const today = toISODate(new Date());

  const completedToday = new Set(
    completions
      .filter((c) => c.completion_date === today)
      .map((c) => c.habit_id),
  );

  return (
    <Screen scroll>
      <View className="mb-5 flex-row gap-2">
        <View className="flex-1">
          <Button title="New habit" onPress={() => router.push("/habits/new")} />
        </View>
        <View className="flex-1">
          <Button
            title="History"
            variant="secondary"
            onPress={() => router.push("/habits/history")}
          />
        </View>
      </View>

      {isLoading ? (
        <LoadingBlock label="Gathering habits…" withOwl />
      ) : habits.length === 0 ? (
        <EmptyState
          title="A gentle rhythm"
          body="Completing a habit awards XP and coins on the server — never by editing balances on the phone."
          actionLabel="New habit"
          onAction={() => router.push("/habits/new")}
          owlState="curious"
        />
      ) : (
        habits.map((habit) => {
          const done = completedToday.has(habit.id);
          return (
            <Pressable
              key={habit.id}
              onPress={() => router.push(`/habits/${habit.id}`)}
              className="mb-3 rounded-3xl p-4"
              style={{ backgroundColor: colors.softSand }}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text
                    style={{
                      color: colors.deepCharcoalPlum,
                      fontFamily: fonts.bodySemibold,
                      fontSize: 17,
                    }}
                  >
                    {habit.title}
                  </Text>
                  <Text
                    className="mt-1"
                    style={{
                      color: colors.deepCharcoalPlum,
                      fontFamily: fonts.body,
                      fontSize: 13,
                      opacity: 0.7,
                    }}
                  >
                    {habit.category} · {habit.frequency} · {habit.difficulty}
                    {habit.is_paused ? " · paused" : ""}
                  </Text>
                </View>
                <Button
                  title={done ? "Done" : "Complete"}
                  variant={done ? "ghost" : "primary"}
                  disabled={done || habit.is_paused}
                  onPress={async () => {
                    try {
                      await completeHabit.mutateAsync({
                        habitId: habit.id,
                        completionDate: today,
                        idempotencyKey: `habit:${habit.id}:${today}`,
                      });
                    } catch (error) {
                      Alert.alert(
                        "Could not complete",
                        error instanceof Error ? error.message : "Try again.",
                      );
                    }
                  }}
                />
              </View>
            </Pressable>
          );
        })
      )}
    </Screen>
  );
}
