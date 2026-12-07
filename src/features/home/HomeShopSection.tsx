import { Button, SectionHeader, SoftCard } from "@/components/ui";
import { AnimatedOwl } from "@/features/companion/components/AnimatedOwl";
import { useEquippedCosmetics } from "@/features/companion/hooks";
import { usePlayerProgress } from "@/features/progress/hooks";
import {
  useInventory,
  useShopItems,
  useShopMutations,
} from "@/features/shop/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Alert, Text, View } from "react-native";

export function HomeShopSection() {
  const router = useRouter();
  const { data: items = [] } = useShopItems();
  const { data: inventory = [] } = useInventory();
  const { data: progress } = usePlayerProgress();
  const { companion } = useEquippedCosmetics();
  const { purchase, equip } = useShopMutations();

  const owned = useMemo(
    () => new Set(inventory.map((row) => row.item_id)),
    [inventory],
  );

  const featured = useMemo(() => {
    const ownedItems = items.filter((item) => owned.has(item.id)).slice(0, 2);
    const teaser = items
      .filter((item) => !owned.has(item.id) && item.price_coins > 0)
      .slice(0, 3);
    return [...ownedItems, ...teaser].slice(0, 3);
  }, [items, owned]);

  const equippedIds = new Set(
    [
      companion?.equipped_outfit_id,
      companion?.equipped_background_id,
    ].filter(Boolean),
  );

  return (
    <View style={{ marginBottom: 20 }}>
      <SectionHeader
        title="Shop"
        actionLabel="Full shop ›"
        onAction={() => router.push("/shop")}
        eyebrow={`${progress?.coins ?? 0} coins`}
      />

      <SoftCard tone="lavender" style={{ marginBottom: 12 }} elevated>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <AnimatedOwl
            state="curious"
            size={64}
            showCaption={false}
            outfitColor={colors.dreamLavender}
            companionVariant={companion?.companion_id ?? "owl"}
            evolutionStage={companion?.evolution_stage ?? "hatchling"}
          />
          <Text
            style={{
              flex: 1,
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 13,
              lineHeight: 19,
            }}
          >
            Peek at a few nest finds. Purchases sync from the server — coins stay
            honest.
          </Text>
        </View>
      </SoftCard>

      {featured.map((item) => {
        const isOwned = owned.has(item.id);
        const isEquipped = equippedIds.has(item.id);
        return (
          <SoftCard key={item.id} style={{ marginBottom: 10 }}>
            <View
              style={{
                marginBottom: 12,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
              }}
            >
              <View
                style={{
                  height: 44,
                  width: 44,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 14,
                  backgroundColor: item.accent_color,
                }}
              >
                <Text style={{ fontSize: 16 }}>✦</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: colors.deepCharcoalPlum,
                    fontFamily: fonts.bodySemibold,
                    fontSize: 15,
                  }}
                >
                  {item.name}
                  {isOwned ? " · owned" : ""}
                  {isEquipped ? " · on" : ""}
                </Text>
                <Text
                  style={{
                    color: colors.mistyBlue,
                    fontFamily: fonts.body,
                    fontSize: 12,
                  }}
                >
                  {isOwned ? "Ready for the nest" : `${item.price_coins} coins`}
                </Text>
              </View>
            </View>
            {isOwned ? (
              <Button
                title={isEquipped ? "Equipped" : "Equip"}
                variant="secondary"
                disabled={isEquipped || equip.isPending}
                onPress={async () => {
                  try {
                    await equip.mutateAsync(item.id);
                  } catch (error) {
                    Alert.alert(
                      "Could not equip",
                      error instanceof Error ? error.message : "Try again.",
                    );
                  }
                }}
              />
            ) : (
              <Button
                title={`Buy · ${item.price_coins}`}
                disabled={purchase.isPending}
                onPress={async () => {
                  try {
                    await purchase.mutateAsync(item.id);
                  } catch (error) {
                    Alert.alert(
                      "Purchase failed",
                      error instanceof Error
                        ? error.message
                        : "Not enough coins or item unavailable.",
                    );
                  }
                }}
              />
            )}
          </SoftCard>
        );
      })}
    </View>
  );
}
