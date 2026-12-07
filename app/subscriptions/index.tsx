import { Button, Screen, SoftCard } from "@/components/ui";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { Text } from "react-native";

/**
 * Morrow is intentionally free — no subscriptions or paywalls.
 * This route remains only so old links do not crash; it never sells entitlements.
 */
export default function SubscriptionsScreen() {
  const router = useRouter();

  return (
    <Screen scroll>
      <Text
        style={{
          marginTop: 16,
          marginBottom: 12,
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.brand,
          fontSize: 28,
        }}
      >
        Morrow is free
      </Text>
      <SoftCard elevated>
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 15,
            lineHeight: 22,
          }}
        >
          There are no subscriptions, premium tiers, or pay-to-win unlocks.
          Coins are earned from real effort (habits, focus, goals) and spent on
          cosmetics in the nest shop. AI companion features are not gated behind
          a paywall.
        </Text>
      </SoftCard>
      <Button
        title="Back"
        variant="secondary"
        style={{ marginTop: 20 }}
        onPress={() => router.back()}
      />
      <Button
        title="Open earn-only shop"
        variant="ghost"
        style={{ marginTop: 10 }}
        onPress={() => router.push("/shop")}
      />
    </Screen>
  );
}
