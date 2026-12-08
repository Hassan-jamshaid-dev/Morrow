import { AnimatedOwl, type OwlState } from "@/features/companion/components/AnimatedOwl";
import { useEquippedCosmetics } from "@/features/companion/hooks";
import { useCelebrationBus } from "@/features/progression/celebrationBus";
import { useHomePlacements, usePlacementMutations } from "@/features/world/placementHooks";
import { colors, fonts, useReducedMotion } from "@/theme";
import { useCallback, useState } from "react";
import {
  Alert,
  ImageBackground,
  Pressable,
  Text,
  View,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DailyGoalPill } from "./DailyGoalPill";
import { ExploreWorldsButton } from "./ExploreWorldsButton";
import { HomeHud } from "./HomeHud";

const worldBg = require("../../../assets/world/home-night.jpg");

export function WorldHomeScene() {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { companion, outfit } = useEquippedCosmetics();
  const busOwl = useCelebrationBus((s) => s.owlState);
  const setOwlState = useCelebrationBus((s) => s.setOwlState);
  const { data: placements = [] } = useHomePlacements();
  const { remove } = usePlacementMutations();
  const [tapMood, setTapMood] = useState<OwlState | null>(null);

  const bounce = useSharedValue(0);

  const onOwlTap = useCallback(() => {
    setTapMood("happy");
    setOwlState("happy");
    if (!reduced) {
      bounce.value = withSequence(
        withTiming(-10, { duration: 140 }),
        withTiming(0, { duration: 180 }),
      );
    }
    setTimeout(() => setTapMood(null), 1200);
  }, [bounce, reduced, setOwlState]);

  const owlLift = useAnimatedStyle(() => ({
    transform: [{ translateY: bounce.value }],
  }));

  const owlState = tapMood ?? busOwl;

  return (
    <ImageBackground source={worldBg} style={{ flex: 1 }} resizeMode="cover">
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + 8,
          paddingBottom: 88,
          paddingHorizontal: 16,
          backgroundColor: "rgba(12, 8, 28, 0.18)",
        }}
      >
        <HomeHud />

        <View style={{ marginTop: 14 }}>
          <ExploreWorldsButton />
        </View>

        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          {placements.map((placement) => (
            <Pressable
              key={placement.id}
              onLongPress={() => {
                Alert.alert(
                  "Remove decoration?",
                  placement.item?.name ?? "Decor",
                  [
                    { text: "Cancel", style: "cancel" },
                    {
                      text: "Remove",
                      style: "destructive",
                      onPress: () => remove.mutateAsync(placement.id),
                    },
                  ],
                );
              }}
              accessibilityLabel={`${placement.item?.name ?? "Decoration"} — long press to remove`}
              style={{
                position: "absolute",
                left: `${placement.position_x * 100}%`,
                top: `${placement.position_y * 100}%`,
                marginLeft: -14,
                marginTop: -14,
                zIndex: 2,
              }}
            >
              <View
                style={{
                  height: 28,
                  width: 28,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 14,
                  backgroundColor: placement.item?.accent_color ?? colors.sage,
                }}
              >
                <Text style={{ fontSize: 12 }}>✦</Text>
              </View>
            </Pressable>
          ))}

          <Pressable
            onPress={onOwlTap}
            accessibilityRole="button"
            accessibilityLabel="Tap your owl"
            style={{ alignItems: "center" }}
          >
            <Animated.View style={owlLift}>
              <AnimatedOwl
                state={owlState}
                evolutionStage={companion?.evolution_stage ?? "hatchling"}
                outfitColor={outfit?.accent_color ?? colors.dreamLavender}
                companionVariant={companion?.companion_id ?? "owl"}
                size={168}
                showCaption={false}
              />
            </Animated.View>
            <Text
              style={{
                marginTop: 8,
                color: colors.hudMuted,
                fontFamily: fonts.bodyMedium,
                fontSize: 13,
                textShadowColor: "rgba(0,0,0,0.45)",
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 4,
              }}
            >
              Tap to say hello
            </Text>
          </Pressable>
        </View>

        <DailyGoalPill />
      </View>
    </ImageBackground>
  );
}
