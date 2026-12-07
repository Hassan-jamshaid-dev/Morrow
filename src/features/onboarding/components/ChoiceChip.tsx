import { colors, fonts } from "@/theme";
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
      className="mb-2 mr-2 rounded-full px-4 py-2.5"
      style={{
        backgroundColor: selected ? colors.dreamLavender : colors.softSand,
      }}
    >
      <Text
        style={{
          color: selected ? colors.warmIvory : colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 14,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
