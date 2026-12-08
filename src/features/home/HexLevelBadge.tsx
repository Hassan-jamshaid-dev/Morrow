import { colors, fonts, shadows } from "@/theme";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useEffect } from "react";
import { useReducedMotion } from "@/theme";

type HexLevelBadgeProps = {
  level: number;
  size?: number;
};

/** Ornate gold hexagonal Lv frame matching mockup HUD. */
export function HexLevelBadge({ level, size = 56 }: HexLevelBadgeProps) {
  const reduced = useReducedMotion();
  const glow = useSharedValue(0.45);

  useEffect(() => {
    if (reduced) {
      glow.value = 0.55;
      return;
    }
    glow.value = withRepeat(
      withTiming(1, {
        duration: 2200,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
  }, [glow, reduced]);

  const aura = useAnimatedStyle(() => ({
    opacity: 0.35 + glow.value * 0.45,
    transform: [{ scale: 0.92 + glow.value * 0.08 }],
  }));

  const barH = size * 0.54;
  const barW = size * 0.92;
  const inner = size * 0.78;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            width: size * 1.25,
            height: size * 1.25,
            borderRadius: size,
            backgroundColor: colors.gold,
          },
          aura,
        ]}
      />

      {[0, 60, -60].map((deg) => (
        <View
          key={deg}
          style={{
            position: "absolute",
            width: barW,
            height: barH,
            borderRadius: 6,
            backgroundColor: colors.gold,
            transform: [{ rotate: `${deg}deg` }],
            ...shadows.goldGlow,
          }}
        />
      ))}

      {[0, 60, -60].map((deg) => (
        <View
          key={`inner-${deg}`}
          style={{
            position: "absolute",
            width: barW * 0.82,
            height: barH * 0.72,
            borderRadius: 5,
            backgroundColor: "#2A1F48",
            transform: [{ rotate: `${deg}deg` }],
          }}
        />
      ))}

      <View
        style={{
          width: inner,
          height: inner * 0.86,
          alignItems: "center",
          justifyContent: "center",
          zIndex: 2,
        }}
      >
        <Text
          style={{
            color: colors.goldSoft,
            fontFamily: fonts.bodySemibold,
            fontSize: size * 0.2,
            letterSpacing: 0.3,
            marginBottom: -2,
          }}
        >
          Lv.
        </Text>
        <Text
          style={{
            color: colors.hudText,
            fontFamily: fonts.heading,
            fontSize: size * 0.34,
            marginTop: -3,
          }}
        >
          {level}
        </Text>
      </View>
    </View>
  );
}
