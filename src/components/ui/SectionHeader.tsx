import { colors, fonts } from "@/theme";
import { Pressable, Text, View } from "react-native";

type SectionHeaderProps = {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  eyebrow?: string;
};

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  eyebrow,
}: SectionHeaderProps) {
  return (
    <View className="mb-2.5">
      {eyebrow ? (
        <Text
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodySemibold,
            fontSize: 11,
            letterSpacing: 1.1,
            textTransform: "uppercase",
            marginBottom: 2,
          }}
        >
          {eyebrow}
        </Text>
      ) : null}
      <View className="flex-row items-center justify-between">
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.heading,
            fontSize: 20,
          }}
        >
          {title}
        </Text>
        {actionLabel && onAction ? (
          <Pressable
            onPress={onAction}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            hitSlop={8}
          >
            <Text
              style={{
                color: colors.mistyBlue,
                fontFamily: fonts.bodyMedium,
                fontSize: 13,
              }}
            >
              {actionLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
