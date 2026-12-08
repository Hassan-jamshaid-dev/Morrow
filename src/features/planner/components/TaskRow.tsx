import { PressableScale } from "@/components/ui";
import { colors, fonts, radii } from "@/theme";
import type { Task } from "@/lib/api";
import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { formatShortDate } from "../dates";

const priorityColor: Record<Task["priority"], string> = {
  low: colors.mistyBlue,
  medium: colors.dreamLavender,
  high: colors.softTerracotta,
};

type TaskRowProps = {
  task: Task;
  onPress: () => void;
  onToggleComplete: () => void;
};

export function TaskRow({ task, onPress, onToggleComplete }: TaskRowProps) {
  const done = task.status === "completed";
  const check = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    check.value = withTiming(done ? 1 : 0, { duration: 180 });
  }, [check, done]);
  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.85 + check.value * 0.15 }],
    opacity: 0.7 + check.value * 0.3,
  }));

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.985}
      style={{
        marginBottom: 12,
        flexDirection: "row",
        alignItems: "center",
        borderRadius: radii.md,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: colors.nightGlass,
        borderWidth: 1,
        borderColor: colors.nightBorder,
      }}
    >
      <PressableScale
        onPress={onToggleComplete}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        scaleTo={0.9}
        style={{
          marginRight: 12,
          height: 24,
          width: 24,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 12,
          backgroundColor: done ? colors.sage : "transparent",
          borderWidth: 2,
          borderColor: done ? colors.sage : colors.dreamLavender,
        }}
      >
        <Animated.View style={checkStyle}>
          {done ? (
            <Text style={{ color: colors.warmIvory, fontSize: 12 }}>✓</Text>
          ) : null}
        </Animated.View>
      </PressableScale>

      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: colors.hudText,
            fontFamily: fonts.bodySemibold,
            fontSize: 16,
            textDecorationLine: done ? "line-through" : "none",
            opacity: done ? 0.65 : 1,
          }}
        >
          {task.title}
        </Text>
        <View
          style={{
            marginTop: 4,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          <View
            style={{
              borderRadius: 999,
              paddingHorizontal: 8,
              paddingVertical: 2,
              backgroundColor: priorityColor[task.priority],
            }}
          >
            <Text
              style={{
                color: colors.warmIvory,
                fontFamily: fonts.bodyMedium,
                fontSize: 11,
                textTransform: "capitalize",
              }}
            >
              {task.priority}
            </Text>
          </View>
          {task.due_at ? (
            <Text
              style={{
                color: colors.hudMuted,
                fontFamily: fonts.body,
                fontSize: 12,
              }}
            >
              {formatShortDate(new Date(task.due_at))}
            </Text>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}
