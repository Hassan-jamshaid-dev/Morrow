import { colors, radii, shadows } from "@/theme";
import type { ReactNode } from "react";
import { Text, type StyleProp, type ViewStyle } from "react-native";

import { PressableScale } from "./PressableScale";

type IconButtonProps = {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
  badge?: string | number;
};

export function IconButton({
  children,
  onPress,
  accessibilityLabel,
  size = 44,
  style,
  badge,
}: IconButtonProps) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          width: size,
          height: size,
          borderRadius: radii.pill,
          backgroundColor: colors.softSand,
          borderWidth: 1,
          borderColor: colors.sage,
          alignItems: "center",
          justifyContent: "center",
          ...shadows.soft,
        },
        style,
      ]}
    >
      {children}
      {badge != null ? (
        <Text
          style={{
            position: "absolute",
            bottom: 4,
            color: colors.deepCharcoalPlum,
            fontSize: 9,
            fontWeight: "600",
          }}
        >
          {badge}
        </Text>
      ) : null}
    </PressableScale>
  );
}
