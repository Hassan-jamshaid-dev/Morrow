import { colors, fonts } from "@/theme";
import { Stack } from "expo-router";

export default function WellnessStackLayout() {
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
      <Stack.Screen name="check-in" options={{ title: "Mood check-in" }} />
      <Stack.Screen name="history" options={{ title: "Check-in history" }} />
      <Stack.Screen name="journal" options={{ title: "Journal" }} />
      <Stack.Screen name="journal/[id]" options={{ title: "Entry" }} />
      <Stack.Screen name="journal-new" options={{ title: "New entry" }} />
      <Stack.Screen name="breathe" options={{ title: "Grounding" }} />
    </Stack>
  );
}
