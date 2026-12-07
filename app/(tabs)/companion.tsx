import { Button, Screen } from "@/components/ui";
import { useConversations } from "@/features/chat/hooks";
import { useEquippedCosmetics } from "@/features/companion/hooks";
import { OwlHomeNest } from "@/features/home/OwlHomeNest";
import { useCelebrationBus } from "@/features/progression/celebrationBus";
import { CompassButton } from "@/features/world/CompassButton";
import { useCurrentEnvironment } from "@/features/world/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { Text, View } from "react-native";

export default function CompanionScreen() {
  const router = useRouter();
  const { companion, outfit, background } = useEquippedCosmetics();
  const { data: conversations = [] } = useConversations();
  const { location } = useCurrentEnvironment();
  const owlState = useCelebrationBus((s) => s.owlState);

  const nestColor =
    location?.accent_color ?? background?.accent_color ?? colors.softSand;

  return (
    <Screen scroll>
      <View className="mb-2 mt-4 flex-row items-center justify-between">
        <Text
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodySemibold,
            fontSize: 13,
            letterSpacing: 1.2,
            textTransform: "uppercase",
          }}
        >
          Companion
        </Text>
        <CompassButton />
      </View>
      <Text
        className="mb-5"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.brand,
          fontSize: 34,
        }}
      >
        Your companion
      </Text>

      <OwlHomeNest
        nestColor={nestColor}
        showDecorControls
        owlState={owlState === "welcoming" ? "idle" : owlState}
      />
      <Text
        className="mb-5 text-center"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          opacity: 0.8,
          lineHeight: 20,
        }}
      >
        Warm, calm, encouraging — never a therapist.
        {"\n"}
        Companion: {companion?.companion_id ?? "owl"} · Outfit:{" "}
        {outfit?.name ?? "None"} · Nest: {location?.name ?? "Nest Clearing"}
      </Text>

      <View
        className="mb-5 rounded-3xl p-5"
        style={{ backgroundColor: colors.softSand }}
      >
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 22,
          }}
        >
          Habits and focus quietly open new places on the compass. Chat never
          grants XP.
        </Text>
        <Text
          className="mt-3"
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodyMedium,
            fontSize: 13,
          }}
        >
          {conversations.length} active{" "}
          {conversations.length === 1 ? "conversation" : "conversations"}
        </Text>
      </View>

      <View className="gap-3">
        <Button
          title="Chat"
          onPress={() => router.push("/companion/chat")}
        />
        <Button
          title="Switch companion"
          variant="secondary"
          onPress={() => router.push("/companions")}
        />
        <Button
          title="Study plan draft"
          variant="ghost"
          onPress={() => router.push("/study-plan")}
        />
        <Button
          title="Explore the World"
          variant="ghost"
          onPress={() => router.push("/world")}
        />
        <Button
          title="Conversation history"
          variant="ghost"
          onPress={() => router.push("/companion/history")}
        />
        <Button
          title="Memory preferences"
          variant="ghost"
          onPress={() => router.push("/companion/memories")}
        />
        <Button
          title="Shop cosmetics"
          variant="warm"
          onPress={() => router.push("/shop")}
        />
      </View>
    </Screen>
  );
}
