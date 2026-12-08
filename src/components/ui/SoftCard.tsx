import { colors, radii, shadows } from "@/theme";
import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

type SoftCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: "sand" | "ivory" | "lavender" | "mist" | "night";
  elevated?: boolean;
  padded?: boolean;
};

const tones: Record<NonNullable<SoftCardProps["tone"]>, string> = {
  sand: colors.softSand,
  ivory: colors.warmIvory,
  lavender: `${colors.dreamLavender}33`,
  mist: `${colors.mistyBlue}22`,
  night: colors.nightGlass,
};

export function SoftCard({
  children,
  style,
  tone = "sand",
  elevated = false,
  padded = true,
}: SoftCardProps) {
  return (
    <View
      style={[
        {
          backgroundColor: tones[tone],
          borderRadius: radii.xl,
          padding: padded ? 16 : 0,
          overflow: "hidden",
          borderWidth: tone === "night" ? 1 : 0,
          borderColor: tone === "night" ? colors.nightBorder : "transparent",
          ...(elevated ? shadows.soft : null),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
