import { SoftCard } from "@/components/ui";
import { colors, fonts, radii } from "@/theme";
import { PressableScale } from "@/components/ui/PressableScale";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

const LINKS: { label: string; href: string; accent: string }[] = [
  { label: "World", href: "/world", accent: colors.mistyBlue },
  { label: "Goals", href: "/goals", accent: colors.sage },
  { label: "Focus", href: "/focus", accent: colors.dreamLavender },
  { label: "Study", href: "/study-plan", accent: colors.softTerracotta },
  { label: "Groups", href: "/groups", accent: colors.mistyBlue },
  { label: "Habits", href: "/habits", accent: colors.sage },
];

export function HomeShortcuts() {
  const router = useRouter();
  return (
    <View className="mb-6">
      <Text
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.heading,
          fontSize: 20,
          marginBottom: 10,
        }}
      >
        Shortcuts
      </Text>
      <SoftCard padded={false}>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            padding: 8,
          }}
        >
          {LINKS.map((link) => (
            <PressableScale
              key={link.href}
              onPress={() => router.push(link.href as never)}
              accessibilityRole="button"
              accessibilityLabel={link.label}
              style={{
                width: "33.33%",
                padding: 6,
              }}
            >
              <View
                style={{
                  borderRadius: radii.lg,
                  paddingVertical: 14,
                  alignItems: "center",
                  backgroundColor: colors.warmIvory,
                  borderWidth: 1,
                  borderColor: `${link.accent}55`,
                }}
              >
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: link.accent,
                    marginBottom: 8,
                  }}
                />
                <Text
                  style={{
                    color: colors.deepCharcoalPlum,
                    fontFamily: fonts.bodyMedium,
                    fontSize: 13,
                  }}
                >
                  {link.label}
                </Text>
              </View>
            </PressableScale>
          ))}
        </View>
      </SoftCard>
    </View>
  );
}
