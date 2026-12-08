import { colors, fonts, motion, useReducedMotion } from "@/theme";
import { memo, useEffect, useMemo } from "react";
import { Text, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

/**
 * Owl mood states. Legacy aliases map into the richer set.
 * greeting → welcoming, resting → sleepy
 */
export type OwlState =
  | "idle"
  | "happy"
  | "excited"
  | "celebrating"
  | "curious"
  | "sleepy"
  | "thinking"
  | "welcoming"
  | "greeting"
  | "speaking"
  | "listening"
  | "resting";

type AnimatedOwlProps = {
  state?: OwlState;
  evolutionStage?: string;
  outfitColor?: string;
  size?: number;
  companionVariant?: string;
  companionEmoji?: string;
  showCaption?: boolean;
  showStateLabel?: boolean;
};

function normalizeState(state: OwlState): Exclude<
  OwlState,
  "greeting" | "resting"
> {
  if (state === "greeting") return "welcoming";
  if (state === "resting") return "sleepy";
  return state;
}

function stageLabel(stage?: string) {
  switch (stage) {
    case "little explorer":
      return "Little explorer";
    case "night guardian":
      return "Night guardian";
    case "wise companion":
      return "Wise companion";
    default:
      return "Hatchling";
  }
}

function variantAccent(variant?: string, outfit?: string) {
  if (variant === "fox") return colors.softTerracotta;
  if (variant === "moth") return colors.mistyBlue;
  return outfit ?? colors.dreamLavender;
}

function OwlFigure({
  size,
  cloak,
  bodyTint,
  showStar,
  lid,
  look,
  wing,
}: {
  size: number;
  cloak: string;
  bodyTint: string;
  showStar: boolean;
  lid: SharedValue<number>;
  look: SharedValue<number>;
  wing: SharedValue<number>;
}) {
  const eyeStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: Math.max(0.08, lid.value) }],
  }));
  const pupilStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: look.value }],
  }));
  const leftWing = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${-12 + wing.value}deg` },
      { translateY: wing.value * 0.4 },
    ],
  }));
  const rightWing = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${12 - wing.value}deg` },
      { translateY: wing.value * 0.4 },
    ],
  }));

  const bodyW = size * 0.72;
  const bodyH = size * 0.78;
  const head = size * 0.52;

  return (
    <View style={{ width: size, height: size, alignItems: "center" }}>
      {/* Left wing */}
      <Animated.View
        style={[
          {
            position: "absolute",
            left: size * 0.02,
            top: size * 0.38,
            width: size * 0.22,
            height: size * 0.34,
            borderRadius: size * 0.12,
            backgroundColor: cloak,
            opacity: 0.85,
          },
          leftWing,
        ]}
      />
      {/* Right wing */}
      <Animated.View
        style={[
          {
            position: "absolute",
            right: size * 0.02,
            top: size * 0.38,
            width: size * 0.22,
            height: size * 0.34,
            borderRadius: size * 0.12,
            backgroundColor: cloak,
            opacity: 0.85,
          },
          rightWing,
        ]}
      />

      {/* Body / cloak */}
      <View
        style={{
          position: "absolute",
          bottom: size * 0.04,
          width: bodyW,
          height: bodyH,
          borderRadius: bodyW * 0.45,
          backgroundColor: cloak,
          alignItems: "center",
        }}
      >
        {/* Belly */}
        <View
          style={{
            position: "absolute",
            bottom: bodyH * 0.12,
            width: bodyW * 0.55,
            height: bodyH * 0.42,
            borderRadius: bodyW * 0.28,
            backgroundColor: bodyTint,
            opacity: 0.9,
          }}
        />
        {showStar ? (
          <View
            style={{
              position: "absolute",
              top: bodyH * 0.22,
              width: size * 0.14,
              height: size * 0.14,
              borderRadius: size * 0.07,
              backgroundColor: colors.softTerracotta,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ fontSize: size * 0.08, color: colors.warmIvory }}>
              ★
            </Text>
          </View>
        ) : null}
      </View>

      {/* Head */}
      <View
        style={{
          position: "absolute",
          top: size * 0.06,
          width: head,
          height: head,
          borderRadius: head / 2,
          backgroundColor: bodyTint,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 3,
          borderColor: cloak,
        }}
      >
        {/* Ear tufts */}
        <View
          style={{
            position: "absolute",
            top: -size * 0.04,
            left: head * 0.12,
            width: 0,
            height: 0,
            borderLeftWidth: size * 0.05,
            borderRightWidth: size * 0.05,
            borderBottomWidth: size * 0.1,
            borderLeftColor: "transparent",
            borderRightColor: "transparent",
            borderBottomColor: cloak,
          }}
        />
        <View
          style={{
            position: "absolute",
            top: -size * 0.04,
            right: head * 0.12,
            width: 0,
            height: 0,
            borderLeftWidth: size * 0.05,
            borderRightWidth: size * 0.05,
            borderBottomWidth: size * 0.1,
            borderLeftColor: "transparent",
            borderRightColor: "transparent",
            borderBottomColor: cloak,
          }}
        />

        {/* Eyes */}
        <View style={{ flexDirection: "row", gap: size * 0.06, marginTop: size * 0.04 }}>
          {[0, 1].map((i) => (
            <Animated.View
              key={i}
              style={[
                {
                  width: size * 0.11,
                  height: size * 0.12,
                  borderRadius: size * 0.06,
                  backgroundColor: colors.warmIvory,
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                },
                eyeStyle,
              ]}
            >
              <Animated.View
                style={[
                  {
                    width: size * 0.055,
                    height: size * 0.055,
                    borderRadius: size * 0.03,
                    backgroundColor: colors.deepCharcoalPlum,
                  },
                  pupilStyle,
                ]}
              />
            </Animated.View>
          ))}
        </View>

        {/* Beak */}
        <View
          style={{
            marginTop: size * 0.02,
            width: 0,
            height: 0,
            borderLeftWidth: size * 0.035,
            borderRightWidth: size * 0.035,
            borderTopWidth: size * 0.045,
            borderLeftColor: "transparent",
            borderRightColor: "transparent",
            borderTopColor: colors.softTerracotta,
          }}
        />
      </View>
    </View>
  );
}

function AnimatedOwlInner({
  state = "idle",
  evolutionStage = "hatchling",
  outfitColor = colors.dreamLavender,
  size = 112,
  companionVariant = "owl",
  companionEmoji,
  showCaption = true,
  showStateLabel = false,
}: AnimatedOwlProps) {
  const reduced = useReducedMotion();
  const mood = normalizeState(state);
  const cloak = variantAccent(companionVariant, outfitColor);
  const bodyTint =
    companionVariant === "fox"
      ? "#F0D5C0"
      : companionVariant === "moth"
        ? "#E8E4F2"
        : colors.warmIvory;

  const bob = useSharedValue(0);
  const scale = useSharedValue(1);
  const tilt = useSharedValue(0);
  const breathe = useSharedValue(1);
  const lid = useSharedValue(1);
  const look = useSharedValue(0);
  const wing = useSharedValue(0);
  const glow = useSharedValue(0.12);

  const seed = useMemo(
    () => 0.85 + ((size + mood.length) % 7) * 0.04,
    [mood.length, size],
  );

  useEffect(() => {
    cancelAnimation(bob);
    cancelAnimation(scale);
    cancelAnimation(tilt);
    cancelAnimation(breathe);
    cancelAnimation(lid);
    cancelAnimation(look);
    cancelAnimation(wing);
    cancelAnimation(glow);

    bob.value = 0;
    scale.value = 1;
    tilt.value = 0;
    breathe.value = 1;
    lid.value = 1;
    look.value = 0;
    wing.value = 0;
    glow.value = 0.12;

    if (reduced) {
      if (mood === "sleepy") lid.value = 0.35;
      if (mood === "curious") tilt.value = -6;
      if (mood === "thinking") tilt.value = 5;
      return;
    }

    const breatheDur = motion.breathe * seed;
    const bobDur = 1700 * seed;

    // Shared organic idle layers
    const startIdleLayers = (opts?: {
      bobAmp?: number;
      breatheAmp?: number;
      look?: boolean;
      blink?: boolean;
      wingAmp?: number;
    }) => {
      const bobAmp = opts?.bobAmp ?? 5;
      const breatheAmp = opts?.breatheAmp ?? 1.03;
      bob.value = withRepeat(
        withTiming(bobAmp, {
          duration: bobDur,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      );
      breathe.value = withRepeat(
        withTiming(breatheAmp, {
          duration: breatheDur,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      );
      if (opts?.look !== false) {
        look.value = withRepeat(
          withSequence(
            withTiming(0, { duration: 900 }),
            withTiming(2.2, { duration: 700, easing: Easing.inOut(Easing.quad) }),
            withTiming(-1.8, { duration: 900 }),
            withTiming(0, { duration: 600 }),
            withDelay(1200, withTiming(0, { duration: 1 })),
          ),
          -1,
          false,
        );
      }
      if (opts?.blink !== false) {
        lid.value = withRepeat(
          withSequence(
            withTiming(1, { duration: motion.blinkMin * seed }),
            withTiming(0.08, { duration: 90 }),
            withTiming(1, { duration: 120 }),
            withTiming(1, { duration: motion.blinkMax * 0.4 }),
            withTiming(0.08, { duration: 80 }),
            withTiming(1, { duration: 100 }),
            withTiming(0.08, { duration: 70 }),
            withTiming(1, { duration: 110 }),
          ),
          -1,
          false,
        );
      }
      wing.value = withRepeat(
        withTiming(opts?.wingAmp ?? 3, {
          duration: 2100 * seed,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      );
    };

    switch (mood) {
      case "sleepy":
        startIdleLayers({ bobAmp: 2.5, breatheAmp: 1.02, wingAmp: 1.5 });
        lid.value = withRepeat(
          withSequence(
            withTiming(0.4, { duration: 1800 }),
            withTiming(0.22, { duration: 1600 }),
          ),
          -1,
          true,
        );
        glow.value = withTiming(0.05, { duration: 600 });
        break;

      case "thinking":
        startIdleLayers({ bobAmp: 3, look: false });
        tilt.value = withRepeat(
          withSequence(
            withTiming(-7, { duration: 700, easing: Easing.inOut(Easing.quad) }),
            withTiming(7, { duration: 700 }),
          ),
          -1,
          true,
        );
        look.value = withRepeat(
          withSequence(
            withTiming(2.5, { duration: 500 }),
            withTiming(-2.5, { duration: 500 }),
          ),
          -1,
          true,
        );
        break;

      case "curious":
        startIdleLayers({ bobAmp: 4, wingAmp: 5 });
        tilt.value = withSequence(
          withTiming(-12, { duration: 320 }),
          withRepeat(
            withSequence(
              withTiming(-8, { duration: 900 }),
              withTiming(-14, { duration: 900 }),
            ),
            -1,
            true,
          ),
        );
        look.value = withRepeat(
          withTiming(3, { duration: 600 }),
          -1,
          true,
        );
        break;

      case "speaking":
      case "listening":
        startIdleLayers({
          bobAmp: mood === "speaking" ? 5 : 3,
          breatheAmp: 1.04,
        });
        scale.value = withRepeat(
          withSequence(
            withTiming(1.04, { duration: 360 }),
            withTiming(1, { duration: 360 }),
          ),
          -1,
          true,
        );
        break;

      case "happy":
        startIdleLayers({ bobAmp: 6, wingAmp: 6 });
        // Squash → stretch → settle
        scale.value = withSequence(
          withTiming(1.16, { duration: 90 }),
          withTiming(0.9, { duration: 110 }),
          withTiming(1.1, { duration: 140 }),
          withTiming(1, { duration: 180 }),
        );
        bob.value = withSequence(
          withTiming(-14, { duration: 140 }),
          withTiming(0, { duration: 220, easing: Easing.out(Easing.cubic) }),
          withRepeat(
            withTiming(6, {
              duration: bobDur,
              easing: Easing.inOut(Easing.sin),
            }),
            -1,
            true,
          ),
        );
        glow.value = withTiming(0.28, { duration: 280 });
        break;

      case "excited":
      case "celebrating":
        startIdleLayers({ bobAmp: 8, breatheAmp: 1.05, wingAmp: 8 });
        scale.value = withSequence(
          withTiming(0.86, { duration: 100 }),
          withTiming(1.18, { duration: 160 }),
          withTiming(0.96, { duration: 120 }),
          withRepeat(
            withSequence(
              withTiming(1.1, { duration: 220 }),
              withTiming(1, { duration: 220 }),
            ),
            mood === "celebrating" ? 5 : 3,
            false,
          ),
        );
        bob.value = withSequence(
          withTiming(-22, {
            duration: 180,
            easing: Easing.out(Easing.cubic),
          }),
          withTiming(0, { duration: 240 }),
          withRepeat(
            withTiming(8, {
              duration: 900,
              easing: Easing.inOut(Easing.sin),
            }),
            -1,
            true,
          ),
        );
        tilt.value = withSequence(
          withTiming(-14, { duration: 140 }),
          withTiming(14, { duration: 140 }),
          withTiming(-8, { duration: 120 }),
          withTiming(0, { duration: 160 }),
          withRepeat(
            withSequence(
              withTiming(-7, { duration: 260 }),
              withTiming(7, { duration: 260 }),
            ),
            3,
            false,
          ),
        );
        glow.value = withTiming(0.42, { duration: 240 });
        break;

      case "welcoming":
        startIdleLayers({ bobAmp: 5, wingAmp: 5 });
        scale.value = withSequence(
          withTiming(1.1, { duration: 260 }),
          withTiming(1, { duration: 260 }),
          withTiming(1.05, { duration: 220 }),
          withTiming(1, { duration: 220 }),
        );
        tilt.value = withSequence(
          withTiming(-8, { duration: 200 }),
          withTiming(8, { duration: 200 }),
          withTiming(0, { duration: 200 }),
        );
        glow.value = withTiming(0.26, { duration: 280 });
        break;

      case "idle":
      default:
        startIdleLayers();
        glow.value = withRepeat(
          withTiming(0.2, {
            duration: 2000 * seed,
            easing: Easing.inOut(Easing.sin),
          }),
          -1,
          true,
        );
        break;
    }

    return () => {
      cancelAnimation(bob);
      cancelAnimation(scale);
      cancelAnimation(tilt);
      cancelAnimation(breathe);
      cancelAnimation(lid);
      cancelAnimation(look);
      cancelAnimation(wing);
      cancelAnimation(glow);
    };
  }, [
    bob,
    breathe,
    glow,
    lid,
    look,
    mood,
    reduced,
    scale,
    seed,
    tilt,
    wing,
  ]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bob.value },
      { scale: scale.value * breathe.value },
      { rotate: `${tilt.value}deg` },
    ],
  }));

  const auraStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  // Fox/moth without custom art: keep emoji fallback for non-owl
  const useEmoji =
    Boolean(companionEmoji) ||
    companionVariant === "fox" ||
    companionVariant === "moth";

  return (
    <View style={{ alignItems: "center" }} pointerEvents="none">
      <Animated.View
        style={[
          {
            position: "absolute",
            width: size * 1.3,
            height: size * 1.3,
            borderRadius: size,
            backgroundColor: cloak,
            top: -size * 0.08,
          },
          auraStyle,
        ]}
      />
      <Animated.View style={animatedStyle}>
        {useEmoji ? (
          <View
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: cloak,
            }}
          >
            <Text style={{ fontSize: size * 0.42 }}>
              {companionEmoji ??
                (companionVariant === "fox"
                  ? "🦊"
                  : companionVariant === "moth"
                    ? "🦋"
                    : "🦉")}
            </Text>
          </View>
        ) : (
          <OwlFigure
            size={size}
            cloak={cloak}
            bodyTint={bodyTint}
            showStar={evolutionStage !== "hatchling"}
            lid={lid}
            look={look}
            wing={wing}
          />
        )}
      </Animated.View>
      {showCaption ? (
        <Text
          style={{
            marginTop: 10,
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.heading,
            fontSize: Math.max(14, size * 0.14),
          }}
        >
          {stageLabel(evolutionStage)}
        </Text>
      ) : null}
      {showStateLabel ? (
        <Text
          style={{
            marginTop: 4,
            color: colors.mistyBlue,
            fontFamily: fonts.bodyMedium,
            fontSize: 12,
            textTransform: "capitalize",
          }}
        >
          {mood}
        </Text>
      ) : null}
    </View>
  );
}

export const AnimatedOwl = memo(AnimatedOwlInner);
