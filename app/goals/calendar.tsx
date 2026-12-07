import { Screen } from "@/components/ui";
import { ErrorBanner, LoadingBlock } from "@/components/ui/StateViews";
import { useGoalCalendar } from "@/features/goals/hooks";
import { colors, fonts } from "@/theme";
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

const STATUS_COLOR: Record<string, string> = {
  green: colors.sage,
  yellow: colors.softTerracotta,
  red: `${colors.softTerracotta}99`,
  neutral: colors.softSand,
};

export default function GoalCalendarScreen() {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  });

  const monthStart = cursor.toISOString().slice(0, 10);
  const { data = [], isLoading, isError, refetch } = useGoalCalendar(monthStart);
  const [selected, setSelected] = useState<string | null>(null);

  const label = useMemo(
    () =>
      cursor.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }),
    [cursor],
  );

  const selectedRow = data.find((row) => row.day === selected);

  return (
    <Screen scroll>
      <View className="mb-4 flex-row items-center justify-between">
        <Pressable
          accessibilityLabel="Previous month"
          onPress={() =>
            setCursor(
              new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() - 1, 1)),
            )
          }
        >
          <Text style={{ fontFamily: fonts.bodySemibold, color: colors.mistyBlue }}>
            ‹ Prev
          </Text>
        </Pressable>
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.heading,
            fontSize: 18,
          }}
        >
          {label}
        </Text>
        <Pressable
          accessibilityLabel="Next month"
          onPress={() =>
            setCursor(
              new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1)),
            )
          }
        >
          <Text style={{ fontFamily: fonts.bodySemibold, color: colors.mistyBlue }}>
            Next ›
          </Text>
        </Pressable>
      </View>

      {isLoading ? <LoadingBlock /> : null}
      {isError ? (
        <ErrorBanner message="Calendar unavailable." onRetry={() => refetch()} />
      ) : null}

      <View className="mb-4 flex-row flex-wrap">
        {data.map((row) => {
          const dayNum = Number(row.day.slice(-2));
          return (
            <Pressable
              key={row.day}
              onPress={() => setSelected(row.day)}
              accessibilityLabel={`${row.day} ${row.status}`}
              className="m-1 items-center justify-center rounded-2xl"
              style={{
                width: "12.5%",
                aspectRatio: 1,
                backgroundColor: STATUS_COLOR[row.status] ?? colors.softSand,
                borderWidth: selected === row.day ? 2 : 0,
                borderColor: colors.dreamLavender,
              }}
            >
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodyMedium,
                  fontSize: 12,
                }}
              >
                {dayNum}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="rounded-3xl p-4" style={{ backgroundColor: colors.softSand }}>
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.bodySemibold,
            fontSize: 15,
          }}
        >
          Day detail
        </Text>
        <Text
          className="mt-2"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 14,
            lineHeight: 20,
          }}
        >
          {selectedRow
            ? `${selectedRow.day}: ${selectedRow.status === "neutral" ? "No daily goals" : selectedRow.status === "green" ? "All daily goals met" : selectedRow.status === "yellow" ? "Some progress" : "No progress yet"}`
            : "Tap a day. Green = complete, yellow = partial, red = none, sand = no daily goals."}
        </Text>
      </View>
    </Screen>
  );
}
