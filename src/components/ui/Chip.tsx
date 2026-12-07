import { colors, fonts, radii } from "@/theme";
import { Text } from "react-native";

import { PressableScale } from "./PressableScale";

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
};

export function Chip({ label, selected = false, onPress }: ChipProps) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.96}
      style={{
        marginBottom: 8,
        marginRight: 8,
        borderRadius: radii.pill,
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: selected ? colors.dreamLavender : colors.softSand,
      }}
    >
      <Text
        style={{
          color: selected ? colors.warmIvory : colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 13,
        }}
      >
        {label}
      </Text>
    </PressableScale>
  );
}
