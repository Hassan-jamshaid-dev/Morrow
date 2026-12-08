import { RewardBurst } from "@/components/ui";
import { colors, fonts, radii, shadows } from "@/theme";
import { Text, View } from "react-native";

import { useCelebrationBus } from "./celebrationBus";
import { LevelUpOverlay } from "./LevelUpOverlay";

/** Global overlay for progression toasts + reward burst + level-up modal. */
export function ProgressionHost() {
  const event = useCelebrationBus((s) => s.event);
  const burstActive = useCelebrationBus((s) => s.burstActive);
  const clearBurst = useCelebrationBus((s) => s.clearBurst);
  const clearEvent = useCelebrationBus((s) => s.clearEvent);

  const showLevelUp = Boolean(event?.leveledUp);

  if (!event && !burstActive) return null;

  return (
    <>
      {showLevelUp && event ? (
        <LevelUpOverlay event={event} onDismiss={clearEvent} />
      ) : null}

      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 56,
          zIndex: 80,
          alignItems: "center",
          paddingHorizontal: 20,
        }}
      >
        <RewardBurst active={burstActive && !showLevelUp} onDone={clearBurst} />
        {event && event.tier !== "none" && !showLevelUp ? (
          <View
            style={{
              marginTop: 8,
              maxWidth: 360,
              width: "100%",
              borderRadius: radii.xl,
              paddingHorizontal: 16,
              paddingVertical: 12,
              backgroundColor:
                event.tier === "major"
                  ? colors.nightPanelSolid
                  : colors.nightGlass,
              borderWidth: 1,
              borderColor: colors.nightBorder,
              ...shadows.lift,
            }}
          >
            <Text
              style={{
                color: colors.hudText,
                fontFamily: fonts.bodySemibold,
                fontSize: 15,
              }}
            >
              {event.headline}
            </Text>
            <Text
              style={{
                marginTop: 4,
                color: colors.hudMuted,
                fontFamily: fonts.body,
                fontSize: 13,
                lineHeight: 18,
              }}
            >
              {event.body}
            </Text>
          </View>
        ) : null}
      </View>
    </>
  );
}
