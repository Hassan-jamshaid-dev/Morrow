import { useActiveSeason } from "@/features/seasonal/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { Pressable, Text } from "react-native";

export function SeasonBanner() {
  const router = useRouter();
  const { data: events = [] } = useActiveSeason();
  const event = events[0];
  if (!event) return null;

  return (
    <Pressable
      onPress={() => router.push("/events")}
      accessibilityLabel={`${event.name} seasonal banner`}
      className="mb-5 rounded-3xl p-4"
      style={{ backgroundColor: event.accent_color }}
    >
      <Text
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodySemibold,
          fontSize: 14,
          letterSpacing: 0.4,
          textTransform: "uppercase",
        }}
      >
        Seasonal
      </Text>
      <Text
        className="mt-1"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.heading,
          fontSize: 20,
        }}
      >
        {event.name}
      </Text>
      <Text
        className="mt-1"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 13,
          lineHeight: 19,
          opacity: 0.9,
        }}
      >
        {event.banner_copy || event.description}
      </Text>
    </Pressable>
  );
}
