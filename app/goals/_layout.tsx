import { colors, fonts } from "@/theme";
import { Stack } from "expo-router";

export default function GoalsStackLayout() {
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
      <Stack.Screen name="index" options={{ title: "Goals" }} />
      <Stack.Screen name="new" options={{ title: "New goal" }} />
      <Stack.Screen name="calendar" options={{ title: "Goal calendar" }} />
    </Stack>
  );
}
