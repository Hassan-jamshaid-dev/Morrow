import { DailyGoalPill } from "@/features/home/DailyGoalPill";
import { ExploreWorldsButton } from "@/features/home/ExploreWorldsButton";
import { HomeHud } from "@/features/home/HomeHud";
import { LivingWorldOwl } from "@/features/home/LivingWorldOwl";
import { WORLD_LAYOUT } from "@/features/home/worldLayout";
import { SparkleField } from "@/features/world/SparkleField";
import { useHomePlacements, usePlacementMutations } from "@/features/world/placementHooks";
import { colors, useReducedMotion } from "@/theme";
import { useEffect } from "react";
import {
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Plate = mockup world with owl nest softened so LivingWorldOwl can breathe
 * without a double-image. HUD chrome is covered by live React overlays.
 */
const worldBg = require("../../../assets/world/home-night-plate.jpg");

/**
 * Home = mockup 2 composition.
 * Full-bleed painted world + floating HUD / explore / daily goal / living owl.
 */
export function WorldHomeScene() {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { width: winW, height: winH } = useWindowDimensions();
  const { data: placements = [] } = useHomePlacements();
  const { remove } = usePlacementMutations();

  const parallax = useSharedValue(0);
  const lantern = useSharedValue(0.55);
  const moon = useSharedValue(0.4);

  useEffect(() => {
    if (reduced) return;
    parallax.value = withRepeat(
      withTiming(1, {
        duration: 9000,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    lantern.value = withRepeat(
      withTiming(1, {
        duration: 3200,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
    moon.value = withRepeat(
      withTiming(1, {
        duration: 4800,
        easing: Easing.inOut(Easing.sin),
      }),
      -1,
      true,
    );
  }, [lantern, moon, parallax, reduced]);

  const worldMotion = useAnimatedStyle(() => ({
    transform: [
      { scale: 1.045 },
      { translateX: (parallax.value - 0.5) * 10 },
      { translateY: (parallax.value - 0.5) * 6 },
    ],
  }));

  const lanternGlow = useAnimatedStyle(() => ({
    opacity: 0.18 + lantern.value * 0.22,
  }));

  const moonGlow = useAnimatedStyle(() => ({
    opacity: 0.22 + moon.value * 0.28,
    transform: [{ scale: 0.92 + moon.value * 0.1 }],
  }));

  // Cover-fit geometry so owl frame maps to on-screen pixels
  const imgW = WORLD_LAYOUT.homeImage.width;
  const imgH = WORLD_LAYOUT.homeImage.height;
  const coverScale = Math.max(winW / imgW, winH / imgH);
  const drawnW = imgW * coverScale;
  const drawnH = imgH * coverScale;
  const offsetX = (winW - drawnW) / 2;
  const offsetY = (winH - drawnH) / 2;

  return (
    <View style={{ flex: 1, backgroundColor: colors.nightDeep }}>
      <Animated.View
        style={[StyleSheet.absoluteFill, worldMotion]}
        pointerEvents="none"
      >
        <Image
          source={worldBg}
          style={{
            position: "absolute",
            left: offsetX - 8,
            top: offsetY - 8,
            width: drawnW + 16,
            height: drawnH + 16,
          }}
          resizeMode="cover"
        />
      </Animated.View>

      {/* Soft vignette so HUD stays legible without flattening the world */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: "transparent",
            borderTopWidth: insets.top + 8,
            borderTopColor: "rgba(12, 8, 28, 0.22)",
            borderBottomWidth: 110,
            borderBottomColor: "rgba(12, 8, 28, 0.32)",
          },
        ]}
      />

      <SparkleField mode="ambient" count={26} seed={42} />

      {/* Moon bloom (upper right) */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            right: winW * 0.06,
            top: winH * 0.08,
            width: 120,
            height: 120,
            borderRadius: 60,
            backgroundColor: "rgba(230, 220, 255, 0.35)",
          },
          moonGlow,
        ]}
      />

      {/* Warm lantern bloom near treehouse (left mid) */}
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            left: winW * 0.08,
            top: winH * 0.34,
            width: 90,
            height: 90,
            borderRadius: 50,
            backgroundColor: "rgba(232, 168, 90, 0.55)",
          },
          lanternGlow,
        ]}
      />

      {/* Owl life layer aligned to cover-fit world coordinates */}
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          left: offsetX,
          top: offsetY,
          width: drawnW,
          height: drawnH,
        }}
      >
        <LivingWorldOwl sceneWidth={drawnW} sceneHeight={drawnH} />
      </View>

      {/* Nest decorations */}
      <View
        pointerEvents="box-none"
        style={{
          position: "absolute",
          left: offsetX,
          top: offsetY,
          width: drawnW,
          height: drawnH,
        }}
      >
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
              zIndex: 5,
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
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.35)",
              }}
            >
              <Text style={{ fontSize: 12 }}>✦</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <View
        pointerEvents="box-none"
        style={{
          flex: 1,
          paddingTop: insets.top + 10,
          paddingBottom: 92,
          paddingHorizontal: 16,
        }}
      >
        <HomeHud />

        <View
          style={{
            marginTop: Math.max(18, winH * 0.02),
            alignItems: "flex-end",
          }}
        >
          <ExploreWorldsButton />
        </View>

        <View style={{ flex: 1 }} />

        <DailyGoalPill />
      </View>
    </View>
  );
}
