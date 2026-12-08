import { motion, useReducedMotion } from "@/theme";
import type { ReactNode } from "react";
import { useRef } from "react";
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  type SharedValue,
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
  // Ref indirection keeps Reanimated mutations outside React Compiler immutability checks.
  const scaleRef = useRef<SharedValue<number>>(scale);
  scaleRef.current = scale;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      disabled={disabled}
      style={[animatedStyle, style]}
      onPressIn={(e) => {
        if (!reduced && !disabled) {
          scaleRef.current.value = withTiming(scaleTo, {
            duration: motion.fast,
          });
        }
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reduced) {
          scaleRef.current.value = withTiming(1, { duration: motion.fast });
        }
        onPressOut?.(e);
      }}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
