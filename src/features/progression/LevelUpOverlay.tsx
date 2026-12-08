import { Button } from "@/components/ui";
import { AnimatedOwl } from "@/features/companion/components/AnimatedOwl";
import { useEquippedCosmetics } from "@/features/companion/hooks";
import { colors, fonts, radii, shadows, useReducedMotion } from "@/theme";
import { Modal, Text, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";

import type { ProgressionEvent } from "./types";

type LevelUpOverlayProps = {
  event: ProgressionEvent;
  onDismiss: () => void;
};

export function LevelUpOverlay({ event, onDismiss }: LevelUpOverlayProps) {
  const reduced = useReducedMotion();
  const { companion, outfit } = useEquippedCosmetics();
  const level = event.level ?? (event.previousLevel ?? 1) + 1;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onDismiss}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(12, 8, 28, 0.72)",
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: 24,
        }}
      >
        <Animated.View
          entering={reduced ? undefined : FadeIn.duration(280)}
          style={{
            width: "100%",
            maxWidth: 360,
            borderRadius: radii.xl,
            paddingHorizontal: 22,
            paddingVertical: 28,
            backgroundColor: colors.nightPanelSolid,
            borderWidth: 1,
            borderColor: colors.nightBorder,
            alignItems: "center",
            ...shadows.goldGlow,
          }}
        >
          <Animated.Text
            entering={reduced ? undefined : ZoomIn.duration(360)}
            style={{
              color: colors.goldSoft,
              fontFamily: fonts.brand,
              fontSize: 36,
              textShadowColor: colors.gold,
              textShadowOffset: { width: 0, height: 0 },
              textShadowRadius: 12,
            }}
          >
            Level Up!
          </Animated.Text>

          <View
            style={{
              marginTop: 14,
              marginBottom: 8,
              width: 72,
              height: 72,
              borderRadius: 36,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "rgba(232, 197, 106, 0.2)",
              borderWidth: 2,
              borderColor: colors.gold,
              ...shadows.goldGlow,
            }}
          >
            <Text
              style={{
                color: colors.goldSoft,
                fontFamily: fonts.bodySemibold,
                fontSize: 12,
              }}
            >
              Lv.
            </Text>
            <Text
              style={{
                color: colors.hudText,
                fontFamily: fonts.heading,
                fontSize: 22,
                marginTop: -2,
              }}
            >
              {level}
            </Text>
          </View>

          <AnimatedOwl
            state="celebrating"
            evolutionStage={companion?.evolution_stage ?? "hatchling"}
            outfitColor={outfit?.accent_color ?? colors.dreamLavender}
            companionVariant={companion?.companion_id ?? "owl"}
            size={120}
            showCaption={false}
          />

          <View
            style={{
              marginTop: 18,
              width: "100%",
              borderRadius: radii.lg,
              paddingVertical: 14,
              paddingHorizontal: 16,
              backgroundColor: colors.nightGlass,
              borderWidth: 1,
              borderColor: colors.nightBorder,
            }}
          >
            <Text
              style={{
                color: colors.hudText,
                fontFamily: fonts.bodySemibold,
                fontSize: 14,
                textAlign: "center",
                marginBottom: 10,
              }}
            >
              ✨ Rewards ✨
            </Text>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-evenly",
              }}
            >
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontSize: 22 }}>🪙</Text>
                <Text
                  style={{
                    marginTop: 4,
                    color: colors.goldSoft,
                    fontFamily: fonts.bodySemibold,
                    fontSize: 16,
                  }}
                >
                  +{event.coinsAwarded || 0}
                </Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontSize: 22 }}>💎</Text>
                <Text
                  style={{
                    marginTop: 4,
                    color: colors.xpFill,
                    fontFamily: fonts.bodySemibold,
                    fontSize: 16,
                  }}
                >
                  +{event.xpAwarded || 0} XP
                </Text>
              </View>
            </View>
          </View>

          <Button
            title="Continue ›"
            variant="warm"
            onPress={onDismiss}
            style={{
              marginTop: 20,
              width: "100%",
              borderRadius: radii.pill,
              backgroundColor: colors.ctaPeach,
            }}
          />
        </Animated.View>
      </View>
    </Modal>
  );
}
