import { EmptyState, IconButton, Screen, SectionHeader } from "@/components/ui";
import { useAchievements } from "@/features/achievements/hooks";
import { useEquippedCosmetics } from "@/features/companion/hooks";
import { HomeGoalCalendar } from "@/features/goals/HomeGoalCalendar";
import { useGoals } from "@/features/goals/hooks";
import { HomeDashboard } from "@/features/home/HomeDashboard";
import { HomeShopSection } from "@/features/home/HomeShopSection";
import { HomeShortcuts } from "@/features/home/HomeShortcuts";
import { OwlHomeNest } from "@/features/home/OwlHomeNest";
import { useCelebrationBus } from "@/features/progression/celebrationBus";
import { HomeProgressStrip } from "@/features/progression/HomeProgressStrip";
import { useProfile } from "@/features/profile/hooks";
import { SeasonBanner } from "@/features/seasonal/SeasonBanner";
import { useInventory } from "@/features/shop/hooks";
import { CompassButton } from "@/features/world/CompassButton";
import { useCurrentEnvironment } from "@/features/world/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

export default function HomeScreen() {
  const router = useRouter();
  const { data: profile } = useProfile();
  const { background } = useEquippedCosmetics();
  const { location } = useCurrentEnvironment();
  const { unlockedCount } = useAchievements();
  const { data: goals = [] } = useGoals();
  const { data: inventory = [] } = useInventory();
  const owlState = useCelebrationBus((s) => s.owlState);

  const name = profile?.display_name?.trim() || "friend";
  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const nestColor =
    location?.accent_color ?? background?.accent_color ?? colors.softSand;

  return (
    <Screen scroll>
      <View className="mb-1 mt-4 flex-row items-center justify-between">
        <Text
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodySemibold,
            fontSize: 13,
            letterSpacing: 1.2,
            textTransform: "uppercase",
          }}
        >
          Home
        </Text>
        <View className="flex-row items-center gap-2">
          <IconButton
            accessibilityLabel="Achievements"
            onPress={() => router.push("/achievements")}
            badge={unlockedCount}
          >
            <Text style={{ fontSize: 16 }}>🏅</Text>
          </IconButton>
          <CompassButton compact />
        </View>
      </View>

      <Text
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          opacity: 0.7,
        }}
      >
        {today}
      </Text>
      <Text
        className="mb-4 mt-1"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.brand,
          fontSize: 34,
        }}
      >
        Hello, {name}
      </Text>

      <OwlHomeNest nestColor={nestColor} owlState={owlState} />

      <HomeProgressStrip />

      {goals.length === 0 ? (
        <View style={{ marginBottom: 16 }}>
          <EmptyState
            title="Start with one gentle goal"
            body="Daily goals feed your calendar and owl celebrations — never streak guilt."
            actionLabel="Create a goal"
            onAction={() => router.push("/goals/new")}
            owlState="curious"
          />
        </View>
      ) : null}

      <HomeDashboard />
      <SeasonBanner />

      <SectionHeader
        title="Calendar"
        actionLabel="Goals ›"
        onAction={() => router.push("/goals")}
      />
      <HomeGoalCalendar />

      {inventory.length === 0 ? (
        <View style={{ marginBottom: 12 }}>
          <EmptyState
            title="Earn a nest find"
            body="Complete a habit or focus block for coins, then visit the shop and place a decoration."
            actionLabel="Open shop"
            onAction={() => router.push("/shop")}
            owlState="curious"
          />
        </View>
      ) : (
        <HomeShopSection />
      )}

      <HomeShortcuts />
    </Screen>
  );
}
