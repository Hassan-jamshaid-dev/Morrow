import { colors, fonts, radii, shadows } from "@/theme";
import {
  ActivityIndicator,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { PressableScale } from "./PressableScale";

type Variant = "primary" | "secondary" | "ghost" | "warm";

type ButtonProps = Omit<PressableProps, "style"> & {
  title: string;
  variant?: Variant;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

const variantStyles: Record<
  Variant,
  { backgroundColor: string; color: string; borderColor?: string }
> = {
  primary: {
    backgroundColor: colors.dreamLavender,
    color: colors.warmIvory,
  },
  secondary: {
    backgroundColor: colors.mistyBlue,
    color: colors.warmIvory,
  },
  warm: {
    backgroundColor: colors.softTerracotta,
    color: colors.warmIvory,
  },
  ghost: {
    backgroundColor: "transparent",
    color: colors.deepCharcoalPlum,
    borderColor: colors.softSand,
  },
};

export function Button({
  title,
  variant = "primary",
  loading = false,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const palette = variantStyles[variant];
  const isDisabled = disabled || loading;

  return (
    <PressableScale
      accessibilityRole="button"
      disabled={isDisabled}
      style={[
        {
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radii.md,
          paddingHorizontal: 20,
          paddingVertical: 14,
          backgroundColor: palette.backgroundColor,
          borderWidth: palette.borderColor ? 1.5 : 0,
          borderColor: palette.borderColor,
          opacity: isDisabled ? 0.55 : 1,
          ...(variant === "primary" || variant === "warm"
            ? shadows.soft
            : null),
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={palette.color} />
      ) : (
        <Text
          style={{
            color: palette.color,
            fontFamily: fonts.bodySemibold,
            fontSize: 16,
          }}
        >
          {title}
        </Text>
      )}
    </PressableScale>
  );
}
