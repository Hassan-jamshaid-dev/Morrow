import { Button, Screen } from "@/components/ui";
import { EmptyState, ErrorBanner, LoadingBlock } from "@/components/ui/StateViews";
import { useGoalMutations, useGoals } from "@/features/goals/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { Alert, Text, View } from "react-native";

export default function GoalsScreen() {
  const router = useRouter();
  const { data: goals = [], isLoading, isError, refetch } = useGoals();
  const { complete, archive } = useGoalMutations();

  return (
    <Screen scroll>
      <View className="mb-4 gap-3">
        <Button title="New goal" onPress={() => router.push("/goals/new")} />
        <Button
          title="Month calendar"
          variant="secondary"
          onPress={() => router.push("/goals/calendar")}
        />
      </View>

      {isLoading ? <LoadingBlock label="Loading goals…" /> : null}
      {isError ? (
        <ErrorBanner message="Could not load goals." onRetry={() => refetch()} />
      ) : null}
      {!isLoading && !isError && goals.length === 0 ? (
        <EmptyState
          title="No goals yet"
          body="Daily, weekly, or monthly goals stay separate from tasks and habits. Progress is paced — no streak guilt."
          actionLabel="Create a goal"
          onAction={() => router.push("/goals/new")}
        />
      ) : null}

      {goals.map((goal) => (
        <View
          key={goal.id}
          className="mb-3 rounded-3xl p-4"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.bodySemibold,
              fontSize: 16,
            }}
          >
            {goal.title}
          </Text>
          <Text
            className="mt-1"
            style={{
              color: colors.mistyBlue,
              fontFamily: fonts.bodyMedium,
              fontSize: 12,
              textTransform: "capitalize",
            }}
          >
            {goal.cadence} · target {goal.target_count}
          </Text>
          {goal.description ? (
            <Text
              className="mt-2"
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.body,
                fontSize: 13,
                lineHeight: 19,
                opacity: 0.85,
              }}
            >
              {goal.description}
            </Text>
          ) : null}
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1">
              <Button
                title="Progress +"
                onPress={async () => {
                  try {
                    await complete.mutateAsync(goal.id);
                    // Feedback via ProgressionHost (owl + toast); Alert only on hard fail
                  } catch (error) {
                    Alert.alert(
                      "Could not update",
                      error instanceof Error ? error.message : "Try again.",
                    );
                  }
                }}
                loading={complete.isPending}
              />
            </View>
            <View className="flex-1">
              <Button
                title="Archive"
                variant="ghost"
                onPress={() => archive.mutateAsync(goal.id)}
              />
            </View>
          </View>
        </View>
      ))}
    </Screen>
  );
}
