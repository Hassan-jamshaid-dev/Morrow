import { Button, Screen } from "@/components/ui";
import {
  PLUS_BENEFITS,
  getRevenueCatApiKey,
} from "@/features/subscriptions/config";
import { usePurchases } from "@/features/subscriptions/PurchasesProvider";
import { colors, fonts } from "@/theme";
import { Text, View } from "react-native";

export default function SubscriptionsScreen() {
  const { configured, loading, isPlus, error, refresh } = usePurchases();
  const keyPresent = Boolean(getRevenueCatApiKey());

  return (
    <Screen scroll>
      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.brand,
          fontSize: 28,
        }}
      >
        Morrow Plus
      </Text>
      <Text
        className="mb-5"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.85,
        }}
      >
        Optional support for soft extras. Never pay-to-win XP, coins, or streak
        protection. Core planner and wellness stay free.
      </Text>

      <View
        className="mb-5 rounded-3xl p-4"
        style={{ backgroundColor: colors.softSand }}
      >
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.bodySemibold,
            fontSize: 15,
          }}
        >
          Status:{" "}
          {!keyPresent
            ? "Subscriptions disabled (no API key)"
            : loading
              ? "Checking…"
              : isPlus
                ? "Plus active"
                : configured
                  ? "Not subscribed"
                  : "SDK not configured"}
        </Text>
        {error ? (
          <Text
            className="mt-2"
            style={{
              color: colors.softTerracotta,
              fontFamily: fonts.body,
              fontSize: 13,
            }}
          >
            {error}
          </Text>
        ) : null}
      </View>

      {PLUS_BENEFITS.map((benefit) => (
        <Text
          key={benefit}
          className="mb-2"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 14,
            lineHeight: 20,
          }}
        >
          · {benefit}
        </Text>
      ))}

      <View className="mt-5 gap-3">
        {keyPresent ? (
          <>
            <Button title="Refresh entitlement" onPress={() => refresh()} />
            <Button
              title="Open store offerings"
              variant="secondary"
              onPress={async () => {
                try {
                  const Purchases = (await import("react-native-purchases"))
                    .default;
                  const offerings = await Purchases.getOfferings();
                  const pkg = offerings.current?.availablePackages?.[0];
                  if (!pkg) {
                    // Honest empty state when catalog not set up
                    return;
                  }
                  await Purchases.purchasePackage(pkg);
                  await refresh();
                } catch {
                  // User cancel or store error — stay calm
                }
              }}
            />
          </>
        ) : (
          <Text
            style={{
              color: colors.mistyBlue,
              fontFamily: fonts.body,
              fontSize: 13,
              lineHeight: 19,
            }}
          >
            Set EXPO_PUBLIC_REVENUECAT_API_KEY to enable purchases. Until then
            this screen stays informative only.
          </Text>
        )}
      </View>
    </Screen>
  );
}
