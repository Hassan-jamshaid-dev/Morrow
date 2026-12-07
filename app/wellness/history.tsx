import { Screen } from "@/components/ui";
import { moodLabel } from "@/features/wellness/moods";
import { useWellbeingHistory } from "@/features/wellness/hooks";
import { colors, fonts } from "@/theme";
import { Text, View } from "react-native";

export default function WellbeingHistoryScreen() {
  const { data: entries = [], isLoading } = useWellbeingHistory();

  return (
    <Screen scroll>
      {isLoading ? (
        <Text style={{ fontFamily: fonts.body, color: colors.deepCharcoalPlum }}>
          Loading…
        </Text>
      ) : entries.length === 0 ? (
        <View
          className="rounded-3xl p-5"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 15,
            }}
          >
            No check-ins yet. They stay private and never unlock rewards.
          </Text>
        </View>
      ) : (
        entries.map((entry) => (
          <View
            key={entry.id}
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
              {entry.skipped ? "Skipped" : moodLabel(entry.mood)}
            </Text>
            <Text
              className="mt-1"
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.body,
                fontSize: 12,
                opacity: 0.7,
              }}
            >
              {new Date(entry.created_at).toLocaleString()}
            </Text>
            {entry.reflection ? (
              <Text
                className="mt-2"
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.body,
                  fontSize: 14,
                  lineHeight: 20,
                }}
              >
                {entry.reflection}
              </Text>
            ) : null}
          </View>
        ))
      )}
    </Screen>
  );
}
