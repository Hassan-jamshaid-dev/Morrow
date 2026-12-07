import { colors, fonts } from "@/theme";
import { Stack } from "expo-router";

export default function PlannerStackLayout() {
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
      <Stack.Screen name="calendar" options={{ title: "Calendar" }} />
      <Stack.Screen name="subjects" options={{ title: "Subjects" }} />
      <Stack.Screen name="task-new" options={{ title: "New task" }} />
      <Stack.Screen name="task/[id]" options={{ title: "Task" }} />
    </Stack>
  );
}
