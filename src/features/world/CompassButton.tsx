import { PressableScale } from "@/components/ui";
import { colors, fonts, radii, shadows } from "@/theme";
import { useRouter } from "expo-router";
import { Text } from "react-native";

type CompassButtonProps = {
  compact?: boolean;
};

export function CompassButton({ compact = false }: CompassButtonProps) {
  const router = useRouter();

  return (
    <PressableScale
      onPress={() => router.push("/world")}
      style={{
        backgroundColor: colors.softSand,
        width: compact ? 44 : 52,
        height: compact ? 44 : 52,
        borderRadius: radii.pill,
        borderWidth: 1,
        borderColor: colors.dreamLavender,
        alignItems: "center",
        justifyContent: "center",
        ...shadows.soft,
      }}
      accessibilityRole="button"
      accessibilityLabel="Open world compass map"
      accessibilityHint="Shows unlocked worlds and locations"
    >
      <Text style={{ fontSize: compact ? 18 : 22 }}>🧭</Text>
      {!compact ? (
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.bodyMedium,
            fontSize: 9,
            marginTop: -2,
          }}
        >
          Map
        </Text>
      ) : null}
    </PressableScale>
  );
}
