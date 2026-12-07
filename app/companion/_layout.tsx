import { colors, fonts } from "@/theme";
import { Stack } from "expo-router";

export default function CompanionStackLayout() {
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
      <Stack.Screen name="chat" options={{ title: "Owl chat" }} />
      <Stack.Screen name="memories" options={{ title: "Memories" }} />
      <Stack.Screen name="history" options={{ title: "Conversations" }} />
    </Stack>
  );
}
