import { useGoalCalendar } from "@/features/goals/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

const STATUS_COLOR: Record<string, string> = {
  green: colors.sage,
  yellow: colors.softTerracotta,
  red: `${colors.softTerracotta}88`,
  neutral: colors.softSand,
};

export function HomeGoalCalendar() {
  const router = useRouter();
  const now = new Date();
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
  )
    .toISOString()
    .slice(0, 10);
  const { data = [] } = useGoalCalendar(monthStart);
  const recent = data.slice(-14);

  return (
    <View className="mb-5 rounded-3xl p-4" style={{ backgroundColor: colors.softSand }}>
      <View className="mb-3 flex-row items-center justify-between">
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.bodySemibold,
            fontSize: 15,
          }}
        >
          Daily goals
        </Text>
        <Pressable
          onPress={() => router.push("/goals/calendar")}
          accessibilityLabel="Open full goal calendar"
        >
          <Text
            style={{
              color: colors.mistyBlue,
              fontFamily: fonts.bodyMedium,
              fontSize: 13,
            }}
          >
            Month ›
          </Text>
        </Pressable>
      </View>
      <View className="flex-row flex-wrap">
        {recent.map((row) => (
          <View
            key={row.day}
            className="m-0.5 h-3 w-3 rounded-full"
            style={{ backgroundColor: STATUS_COLOR[row.status] ?? colors.softSand }}
            accessibilityLabel={`${row.day} ${row.status}`}
          />
        ))}
      </View>
      <Text
        className="mt-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 12,
          opacity: 0.75,
        }}
      >
        Sage complete · terracotta partial · sand no daily goals
      </Text>
    </View>
  );
}
