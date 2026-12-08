/* eslint-disable react-hooks/immutability -- Reanimated shared values are intentionally mutated */
import { WORLD_LAYOUT } from "@/features/home/worldLayout";
import { useCelebrationBus } from "@/features/progression/celebrationBus";
import { SparkleField } from "@/features/world/SparkleField";
import { colors, useReducedMotion } from "@/theme";
import { useCallback, useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

const owlSprite = require("../../../assets/world/owl-home.png");

type LivingWorldOwlProps = {
  sceneWidth: number;
  sceneHeight: number;
};

type IdleAct = "hum" | "flap" | "scratch";

const ACTS: IdleAct[] = ["hum", "flap", "scratch"];
const NOTE_GLYPHS = ["♪", "♫", "♩"] as const;

function randBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function pickAct(exclude?: IdleAct | null): IdleAct {
  const pool = exclude ? ACTS.filter((a) => a !== exclude) : ACTS;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

type MusicNoteProps = {
  active: boolean;
  index: number;
  width: number;
  height: number;
  onDone: () => void;
};

function MusicNote({ active, index, width, height, onDone }: MusicNoteProps) {
  const progress = useSharedValue(0);
  const drift = (index % 2 === 0 ? -1 : 1) * (8 + index * 4);

  useEffect(() => {
    cancelAnimation(progress);
    if (!active) {
      progress.value = 0;
      return;
    }
    progress.value = 0;
    progress.value = withDelay(
      index * 180,
      withTiming(
        1,
        {
          duration: 1100 + index * 120,
          easing: Easing.out(Easing.quad),
        },
        (finished) => {
          if (finished && index === 2) {
            runOnJS(onDone)();
          }
        },
      ),
    );
  }, [active, index, onDone, progress]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p <= 0 ? 0 : Math.max(0, 1 - p * 1.15),
      transform: [
        { translateX: drift * p + Math.sin(p * Math.PI * 2) * 4 },
        { translateY: -p * (height * 0.28 + index * 6) },
        { scale: 0.55 + p * 0.55 },
        { rotate: `${-12 + index * 10 + p * 18}deg` },
      ],
    };
  });

  return (
    <Animated.Text
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: width * 0.48,
          top: height * 0.28,
          fontSize: 14 + index * 2,
          color: colors.goldSoft,
          textShadowColor: "rgba(10, 6, 24, 0.35)",
          textShadowOffset: { width: 0, height: 1 },
          textShadowRadius: 2,
        },
        style,
      ]}
    >
      {NOTE_GLYPHS[index % NOTE_GLYPHS.length]}
    </Animated.Text>
  );
}

/**
 * Painted-owl life layer: subtle breathe, rotating personality idles
 * (hum / wing flap / scratch), tap squash-stretch + sparkle burst.
 */
export function LivingWorldOwl({
  sceneWidth,
  sceneHeight,
}: LivingWorldOwlProps) {
  const reduced = useReducedMotion();
  const setOwlState = useCelebrationBus((s) => s.setOwlState);
  const busOwl = useCelebrationBus((s) => s.owlState);
  const [burstKey, setBurstKey] = useState(0);
  const [burstActive, setBurstActive] = useState(false);
  const [notesActive, setNotesActive] = useState(false);

  const actBusyRef = useRef(false);
  const lastActRef = useRef<IdleAct | null>(null);
  const scheduleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const breathe = useSharedValue(1);
  const shadow = useSharedValue(0.32);
  const glow = useSharedValue(0.18);

  const bodyX = useSharedValue(1);
  const bodyY = useSharedValue(1);
  const bodyTilt = useSharedValue(0);
  const bodyBob = useSharedValue(0);
  const humSway = useSharedValue(0);

  const leftWing = useSharedValue(0);
  const rightWing = useSharedValue(0);
  const wingOpacity = useSharedValue(0);

  const legLift = useSharedValue(0);
  const legScratch = useSharedValue(0);
  const legOpacity = useSharedValue(0);

  const reactX = useSharedValue(1);
  const reactY = useSharedValue(1);
  const reactBob = useSharedValue(0);
  const reactTilt = useSharedValue(0);

  const frame = WORLD_LAYOUT.owlFrame;
  const left = frame.left * sceneWidth;
  const top = frame.top * sceneHeight;
  const width = frame.width * sceneWidth;
  const height = frame.height * sceneHeight;

  const clearTimers = useCallback(() => {
    if (scheduleTimerRef.current) {
      clearTimeout(scheduleTimerRef.current);
      scheduleTimerRef.current = null;
    }
    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  const resetPersonalityValues = useCallback(() => {
    cancelAnimation(bodyX);
    cancelAnimation(bodyY);
    cancelAnimation(bodyTilt);
    cancelAnimation(bodyBob);
    cancelAnimation(humSway);
    cancelAnimation(leftWing);
    cancelAnimation(rightWing);
    cancelAnimation(wingOpacity);
    cancelAnimation(legLift);
    cancelAnimation(legScratch);
    cancelAnimation(legOpacity);
    bodyX.value = 1;
    bodyY.value = 1;
    bodyTilt.value = 0;
    bodyBob.value = 0;
    humSway.value = 0;
    leftWing.value = 0;
    rightWing.value = 0;
    wingOpacity.value = 0;
    legLift.value = 0;
    legScratch.value = 0;
    legOpacity.value = 0;
  }, [
    bodyBob,
    bodyTilt,
    bodyX,
    bodyY,
    humSway,
    leftWing,
    legLift,
    legOpacity,
    legScratch,
    rightWing,
    wingOpacity,
  ]);

  // Idle personality scheduler — picks among hum / flap / scratch
  useEffect(() => {
    mountedRef.current = true;
    cancelAnimation(breathe);
    cancelAnimation(shadow);
    cancelAnimation(glow);
    clearTimers();
    resetPersonalityValues();
    setNotesActive(false);
    actBusyRef.current = false;

    if (reduced) {
      breathe.value = 1;
      shadow.value = 0.3;
      glow.value = 0.18;
      return () => {
        mountedRef.current = false;
        clearTimers();
      };
    }

    // Micro breathe only — no continuous whole-sprite bob
    breathe.value = withRepeat(
      withTiming(1.012, {
        duration: 3200,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    shadow.value = withRepeat(
      withTiming(0.42, {
        duration: 3200,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    glow.value = withRepeat(
      withTiming(0.28, {
        duration: 2800,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );

    const finishAndReschedule = () => {
      if (!mountedRef.current) return;
      settleTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        resetPersonalityValues();
        setNotesActive(false);
        actBusyRef.current = false;
        queueNext();
      }, randBetween(450, 900));
    };

    const runHum = () => {
      setNotesActive(true);
      humSway.value = withRepeat(
        withSequence(
          withTiming(-2.5, {
            duration: 420,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(2.5, {
            duration: 420,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        3,
        true,
      );
      bodyY.value = withSequence(
        withTiming(1.015, { duration: 500 }),
        withTiming(1, { duration: 500 }),
        withTiming(1.012, { duration: 500 }),
        withTiming(1, {
          duration: 400,
        }, (finished) => {
          if (finished) runOnJS(finishAndReschedule)();
        }),
      );
    };

    const runFlap = () => {
      wingOpacity.value = withTiming(0.9, { duration: 60 });
      const beat = withSequence(
        withTiming(1, { duration: 55, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 55, easing: Easing.in(Easing.quad) }),
      );
      leftWing.value = withRepeat(beat, 8, false);
      rightWing.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 55, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 55, easing: Easing.in(Easing.quad) }),
        ),
        8,
        false,
      );
      bodyX.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 55 }),
          withTiming(0.92, { duration: 55 }),
        ),
        8,
        false,
      );
      bodyY.value = withRepeat(
        withSequence(
          withTiming(0.94, { duration: 55 }),
          withTiming(1.04, { duration: 55 }),
        ),
        8,
        false,
      );
      bodyBob.value = withRepeat(
        withSequence(
          withTiming(-5, { duration: 55 }),
          withTiming(0, { duration: 55 }),
        ),
        8,
        false,
      );
      wingOpacity.value = withDelay(
        900,
        withTiming(0, {
          duration: 120,
        }, (finished) => {
          if (finished) runOnJS(finishAndReschedule)();
        }),
      );
    };

    const runScratch = () => {
      const scratchMs = 200 + 5 * 180;
      legOpacity.value = withTiming(1, { duration: 80 });
      bodyTilt.value = withTiming(6, {
        duration: 180,
        easing: Easing.out(Easing.quad),
      });
      legLift.value = withTiming(1, {
        duration: 200,
        easing: Easing.out(Easing.cubic),
      });
      legScratch.value = withDelay(
        200,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 90 }),
            withTiming(0, { duration: 90 }),
          ),
          5,
          false,
        ),
      );
      bodyTilt.value = withDelay(
        scratchMs,
        withTiming(0, {
          duration: 220,
        }, (finished) => {
          if (finished) runOnJS(finishAndReschedule)();
        }),
      );
      legLift.value = withDelay(scratchMs, withTiming(0, { duration: 200 }));
      legOpacity.value = withDelay(
        scratchMs + 100,
        withTiming(0, { duration: 140 }),
      );
    };

    const queueNext = () => {
      if (!mountedRef.current) return;
      const gapMs = randBetween(4000, 10000);
      scheduleTimerRef.current = setTimeout(() => {
        if (!mountedRef.current || actBusyRef.current) {
          queueNext();
          return;
        }
        actBusyRef.current = true;
        const act = pickAct(lastActRef.current);
        lastActRef.current = act;
        if (act === "hum") runHum();
        else if (act === "flap") runFlap();
        else runScratch();
      }, gapMs);
    };

    queueNext();

    return () => {
      mountedRef.current = false;
      clearTimers();
      resetPersonalityValues();
      cancelAnimation(breathe);
      cancelAnimation(shadow);
      cancelAnimation(glow);
    };
  }, [
    breathe,
    bodyBob,
    bodyTilt,
    bodyX,
    bodyY,
    clearTimers,
    glow,
    humSway,
    leftWing,
    legLift,
    legOpacity,
    legScratch,
    reduced,
    resetPersonalityValues,
    rightWing,
    shadow,
    wingOpacity,
  ]);

  const playTapReaction = useCallback(
    (kind: "tap" | "celebrate" = "tap") => {
      cancelAnimation(reactX);
      cancelAnimation(reactY);
      cancelAnimation(reactBob);
      cancelAnimation(reactTilt);

      if (kind === "celebrate") {
        reactX.value = withSequence(
          withTiming(1.12, { duration: 140 }),
          withSpring(0.92, { damping: 6, stiffness: 180 }),
          withSpring(1.08, { damping: 8, stiffness: 160 }),
          withSpring(1, { damping: 10, stiffness: 140 }),
        );
        reactY.value = withSequence(
          withTiming(0.88, { duration: 120 }),
          withTiming(1.14, { duration: 160 }),
          withSpring(1, { damping: 9, stiffness: 150 }),
        );
        reactBob.value = withSequence(
          withTiming(-20, { duration: 180 }),
          withSpring(0, { damping: 8, stiffness: 140 }),
        );
        return;
      }

      reactX.value = withSequence(
        withTiming(1.18, { duration: 90, easing: Easing.out(Easing.quad) }),
        withTiming(0.86, { duration: 110 }),
        withSpring(1.1, { damping: 7, stiffness: 200 }),
        withSpring(0.96, { damping: 8, stiffness: 170 }),
        withSpring(1, { damping: 10, stiffness: 150 }),
      );
      reactY.value = withSequence(
        withTiming(0.82, { duration: 90 }),
        withTiming(1.18, { duration: 130 }),
        withSpring(1, { damping: 9, stiffness: 160 }),
      );
      reactBob.value = withSequence(
        withTiming(-16, { duration: 160, easing: Easing.out(Easing.cubic) }),
        withSpring(0, { damping: 8, stiffness: 140 }),
      );
      reactTilt.value = withSequence(
        withTiming(-10, { duration: 120 }),
        withTiming(10, { duration: 140 }),
        withTiming(-6, { duration: 120 }),
        withSpring(0, { damping: 10, stiffness: 120 }),
      );
    },
    [reactBob, reactTilt, reactX, reactY],
  );

  useEffect(() => {
    if (reduced) return;
    if (
      busOwl !== "celebrating" &&
      busOwl !== "excited" &&
      busOwl !== "happy"
    ) {
      return;
    }
    const t = setTimeout(() => {
      playTapReaction("celebrate");
      setBurstKey((k) => k + 1);
      setBurstActive(true);
    }, 0);
    return () => clearTimeout(t);
  }, [busOwl, playTapReaction, reduced]);

  const onTap = useCallback(() => {
    setOwlState("happy");
    setBurstKey((k) => k + 1);
    setBurstActive(true);
    if (!reduced) {
      playTapReaction("tap");
    }
    setTimeout(() => setOwlState("idle"), reduced ? 900 : 1400);
  }, [playTapReaction, reduced, setOwlState]);

  const onNotesDone = useCallback(() => {
    setNotesActive(false);
  }, []);

  const owlStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bodyBob.value + reactBob.value },
      { scaleX: reactX.value * bodyX.value },
      { scaleY: reactY.value * bodyY.value * breathe.value },
      {
        rotate: `${bodyTilt.value + humSway.value + reactTilt.value}deg`,
      },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    opacity: shadow.value * 0.55,
    transform: [
      { scaleX: 0.85 + (1.05 - breathe.value) * 2.2 },
      { scaleY: 1 },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  const leftWingStyle = useAnimatedStyle(() => ({
    opacity: wingOpacity.value,
    transform: [
      { rotate: `${-18 - leftWing.value * 42}deg` },
      { translateY: -leftWing.value * height * 0.08 },
      { scaleY: 0.85 + leftWing.value * 0.35 },
    ],
  }));

  const rightWingStyle = useAnimatedStyle(() => ({
    opacity: wingOpacity.value,
    transform: [
      { rotate: `${18 + rightWing.value * 42}deg` },
      { translateY: -rightWing.value * height * 0.08 },
      { scaleY: 0.85 + rightWing.value * 0.35 },
    ],
  }));

  const legStyle = useAnimatedStyle(() => ({
    opacity: legOpacity.value,
    transform: [
      {
        translateY:
          -legLift.value * height * 0.22 + legScratch.value * height * 0.04,
      },
      {
        translateX:
          legLift.value * width * 0.02 + legScratch.value * width * 0.035,
      },
      { rotate: `${-25 - legLift.value * 35 + legScratch.value * 28}deg` },
    ],
  }));

  const wingColor = "rgba(156, 148, 196, 0.92)";
  const wingEdge = "rgba(98, 88, 140, 0.55)";
  const clawColor = "#E8954A";

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left,
        top,
        width,
        height: height + 24,
        zIndex: 4,
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            alignSelf: "center",
            bottom: 10,
            width: width * 0.55,
            height: 16,
            borderRadius: 20,
            backgroundColor: "rgba(10, 6, 24, 0.55)",
          },
          shadowStyle,
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            alignSelf: "center",
            top: height * 0.1,
            width: width * 0.7,
            height: height * 0.7,
            borderRadius: width,
            backgroundColor: colors.glowLavender,
          },
          glowStyle,
        ]}
      />

      <Pressable
        onPress={onTap}
        accessibilityRole="button"
        accessibilityLabel="Tap your owl companion"
        style={StyleSheet.absoluteFill}
      >
        <Animated.View style={[{ width, height }, owlStyle]}>
          <Image
            source={owlSprite}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
          />

          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                left: width * 0.02,
                top: height * 0.38,
                width: width * 0.28,
                height: height * 0.32,
                borderRadius: width * 0.16,
                backgroundColor: wingColor,
                borderWidth: 1,
                borderColor: wingEdge,
              },
              leftWingStyle,
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                right: width * 0.02,
                top: height * 0.38,
                width: width * 0.28,
                height: height * 0.32,
                borderRadius: width * 0.16,
                backgroundColor: wingColor,
                borderWidth: 1,
                borderColor: wingEdge,
              },
              rightWingStyle,
            ]}
          />

          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                right: width * 0.28,
                bottom: height * 0.08,
                width: width * 0.1,
                height: height * 0.22,
                alignItems: "center",
              },
              legStyle,
            ]}
          >
            <View
              style={{
                width: width * 0.045,
                height: height * 0.14,
                borderRadius: width * 0.03,
                backgroundColor: clawColor,
              }}
            />
            <View style={{ flexDirection: "row", marginTop: -2, gap: 2 }}>
              {[0, 1, 2].map((i) => (
                <View
                  key={i}
                  style={{
                    width: width * 0.028,
                    height: height * 0.045,
                    borderRadius: 3,
                    backgroundColor: clawColor,
                    transform: [{ rotate: `${-20 + i * 20}deg` }],
                  }}
                />
              ))}
            </View>
          </Animated.View>
        </Animated.View>
      </Pressable>

      {[0, 1, 2].map((i) => (
        <MusicNote
          key={`note-${i}`}
          active={notesActive}
          index={i}
          width={width}
          height={height}
          onDone={onNotesDone}
        />
      ))}

      <SparkleField
        key={burstKey}
        mode="burst"
        active={burstActive && burstKey > 0}
        count={16}
        seed={burstKey + 11}
      />
    </View>
  );
}
