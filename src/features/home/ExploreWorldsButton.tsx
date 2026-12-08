import { PressableScale } from "@/components/ui";
import { colors, fonts, radii, shadows } from "@/theme";
import { useRouter } from "expo-router";
import { Text } from "react-native";

export function ExploreWorldsButton() {
  const router = useRouter();

  return (
    <PressableScale
      onPress={() => router.push("/world")}
      accessibilityRole="button"
      accessibilityLabel="Explore worlds"
      style={{
        alignSelf: "flex-end",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: radii.pill,
        backgroundColor: colors.nightGlass,
        borderWidth: 1,
        borderColor: colors.nightBorder,
        ...shadows.soft,
      }}
    >
      <Text style={{ fontSize: 14 }}>🧭</Text>
      <Text
        style={{
          color: colors.hudText,
          fontFamily: fonts.bodySemibold,
          fontSize: 13,
        }}
      >
        Explore Worlds
      </Text>
      <Text style={{ color: colors.hudMuted, fontSize: 14 }}>›</Text>
    </PressableScale>
  );
}
