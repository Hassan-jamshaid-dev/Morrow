import { colors, fonts } from "@/theme";
import { Stack } from "expo-router";

export default function HabitsStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.warmIvory },
        headerTintColor: colors.deepCharcoalPlum,
        headerTitleStyle: { fontFamily: fonts.heading },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.warmIvory },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Habits" }} />
      <Stack.Screen name="new" options={{ title: "New habit" }} />
      <Stack.Screen name="[id]" options={{ title: "Habit" }} />
      <Stack.Screen name="history" options={{ title: "History" }} />
    </Stack>
  );
}
