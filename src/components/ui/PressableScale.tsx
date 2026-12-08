import { motion, useReducedMotion } from "@/theme";
import type { ReactNode } from "react";
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style"> & {
  children: ReactNode;
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
};

/** Hardware-accelerated press feedback; no-ops scale when reduce-motion is on. */
export function PressableScale({
  children,
  scaleTo = motion.pressScale,
  style,
  onPressIn,
  onPressOut,
  disabled,
  ...rest
}: Props) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      disabled={disabled}
      style={[animatedStyle, style]}
      onPressIn={(e) => {
        if (!reduced && !disabled) {
          // Reanimated shared values are mutable by design.
          // eslint-disable-next-line react-hooks/immutability -- Reanimated SV write
          scale.value = withTiming(scaleTo, { duration: motion.fast });
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reduced) {
          // eslint-disable-next-line react-hooks/immutability -- Reanimated SV write
          scale.value = withTiming(1, { duration: motion.fast });
        }
        onPressOut?.(e);
      }}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
