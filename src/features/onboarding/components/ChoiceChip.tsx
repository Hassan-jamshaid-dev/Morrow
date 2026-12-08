import { colors, fonts, radii, shadows } from "@/theme";
import { Pressable, Text } from "react-native";

type ChoiceChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

export function ChoiceChip({ label, selected, onPress }: ChoiceChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{
        marginBottom: 10,
        marginRight: 10,
        borderRadius: radii.pill,
        paddingHorizontal: 18,
        paddingVertical: 12,
        backgroundColor: selected ? colors.dreamLavender : colors.nightGlass,
        borderWidth: 1,
        borderColor: selected ? colors.goldSoft : colors.nightBorder,
        ...(selected ? shadows.glow : null),
      }}
    >
      <Text
        style={{
          color: selected ? colors.nightDeep : colors.hudText,
          fontFamily: fonts.bodyMedium,
          fontSize: 15,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
