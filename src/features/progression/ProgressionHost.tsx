import { RewardBurst } from "@/components/ui";
import { colors, fonts, radii, shadows } from "@/theme";
import { Text, View } from "react-native";

import { useCelebrationBus } from "./celebrationBus";

/** Global overlay for progression toasts + reward burst (non-blocking). */
export function ProgressionHost() {
  const event = useCelebrationBus((s) => s.event);
  const burstActive = useCelebrationBus((s) => s.burstActive);
  const clearBurst = useCelebrationBus((s) => s.clearBurst);

  if (!event && !burstActive) return null;

  return (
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
      <RewardBurst active={burstActive} onDone={clearBurst} />
      {event && event.tier !== "none" ? (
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
                ? colors.dreamLavender
                : colors.softSand,
            ...shadows.lift,
          }}
        >
          <Text
            style={{
              color:
                event.tier === "major"
                  ? colors.warmIvory
                  : colors.deepCharcoalPlum,
              fontFamily: fonts.bodySemibold,
              fontSize: 15,
            }}
          >
            {event.headline}
          </Text>
          <Text
            style={{
              marginTop: 4,
              color:
                event.tier === "major"
                  ? colors.warmIvory
                  : colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 13,
              lineHeight: 18,
              opacity: 0.92,
            }}
          >
            {event.body}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
