import { Button, Screen } from "@/components/ui";
import { EmptyState, ErrorBanner, LoadingBlock } from "@/components/ui/StateViews";
import {
  useActiveSeason,
  useCompleteEventChallenge,
  useEventChallenges,
  useEventProgress,
} from "@/features/seasonal/hooks";
import { colors, fonts } from "@/theme";
import { Alert, Text, View } from "react-native";

export default function EventsScreen() {
  const { data: events = [], isLoading, isError, refetch } = useActiveSeason();
  const event = events[0];
  const challenges = useEventChallenges(event?.id);
  const progress = useEventProgress();
  const complete = useCompleteEventChallenge();
  const progressMap = new Map(
    (progress.data ?? []).map((row) => [row.challenge_id, row]),
  );

  if (isLoading) {
    return (
      <Screen>
        <LoadingBlock label="Checking seasons…" />
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen>
        <ErrorBanner message="Events unavailable." onRetry={() => refetch()} />
      </Screen>
    );
  }

  if (!event) {
    return (
      <Screen>
        <EmptyState
          title="No active season"
          body="When a seasonal event is live, it appears here with gentle challenges — never guilt."
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View
        className="mb-5 rounded-3xl p-5"
        style={{ backgroundColor: event.accent_color }}
      >
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.brand,
            fontSize: 28,
          }}
        >
          {event.name}
        </Text>
        <Text
          className="mt-2"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 14,
            lineHeight: 21,
          }}
        >
          {event.description}
        </Text>
      </View>

      {(challenges.data ?? []).map((challenge) => {
        const row = progressMap.get(challenge.id);
        const done = Boolean(row?.completed_at);
        return (
          <View
            key={challenge.id}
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
              {challenge.title}
            </Text>
            <Text
              className="mt-1 mb-3"
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.body,
                fontSize: 13,
                lineHeight: 19,
                opacity: 0.85,
              }}
            >
              {challenge.description}
              {"\n"}
              Progress {row?.progress ?? 0}/{challenge.target_count}
              {done ? " · complete" : ""}
            </Text>
            <Button
              title={done ? "Completed" : "Log progress"}
              disabled={done || complete.isPending}
              onPress={async () => {
                try {
                  await complete.mutateAsync(challenge.id);
                } catch (error) {
                  Alert.alert(
                    "Could not update",
                    error instanceof Error ? error.message : "Try again.",
                  );
                }
              }}
            />
          </View>
        );
      })}
    </Screen>
  );
}
