import { Chip, EmptyState, Screen, SoftCard } from "@/components/ui";
import { AnimatedOwl } from "@/features/companion/components/AnimatedOwl";
import { useCompanion } from "@/features/companion/hooks";
import { useCelebrationBus } from "@/features/progression/celebrationBus";
import { usePlayerProgress } from "@/features/progress/hooks";
import { ShopItemCard } from "@/features/shop/components/ShopItemCard";
import { useInventory, useShopItems, useShopMutations } from "@/features/shop/hooks";
import type { ShopItem } from "@/lib/supabase";
import { colors, fonts } from "@/theme";
import { useMemo, useState } from "react";
import { Alert, Text, View } from "react-native";

type TabKey = "featured" | "outfit" | "accessory" | "environment" | "owned";

export default function ShopScreen() {
  const [tab, setTab] = useState<TabKey>("featured");
  const { data: items = [] } = useShopItems();
  const { data: inventory = [] } = useInventory();
  const { data: progress } = usePlayerProgress();
  const { data: companion } = useCompanion();
  const { purchase, equip } = useShopMutations();
  const [busyId, setBusyId] = useState<string | null>(null);
  const owlState = useCelebrationBus((s) => s.owlState);

  const ownedIds = useMemo(
    () => new Set(inventory.map((row) => row.item_id)),
    [inventory],
  );

  const byId = useMemo(
    () => Object.fromEntries(items.map((item) => [item.id, item])),
    [items],
  );

  const visible: ShopItem[] = useMemo(() => {
    if (tab === "owned") {
      return inventory
        .map((row) => byId[row.item_id])
        .filter((item): item is ShopItem => Boolean(item));
    }
    if (tab === "featured") {
      return items.filter((item) => item.sort_order <= 10).slice(0, 3);
    }
    return items.filter((item) => item.category === tab);
  }, [byId, inventory, items, tab]);

  function isEquipped(item: ShopItem) {
    if (item.equip_slot === "background") {
      return companion?.equipped_background_id === item.id;
    }
    return companion?.equipped_outfit_id === item.id;
  }

  async function handlePurchase(item: ShopItem) {
    setBusyId(item.id);
    try {
      const result = await purchase.mutateAsync(item.id);
      const duplicate =
        typeof result === "object" &&
        result &&
        "duplicate" in result &&
        Boolean((result as { duplicate: boolean }).duplicate);
      if (duplicate) {
        Alert.alert("Already owned", "This cosmetic is already in your inventory.");
      }
      // Fresh purchase feedback via ProgressionHost
    } catch (error) {
      Alert.alert(
        "Purchase failed",
        error instanceof Error ? error.message : "Try again.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleEquip(item: ShopItem) {
    setBusyId(item.id);
    try {
      await equip.mutateAsync(item.id);
    } catch (error) {
      Alert.alert(
        "Could not equip",
        error instanceof Error ? error.message : "Try again.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen scroll>
      <SoftCard style={{ marginBottom: 16 }} elevated>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <AnimatedOwl
            state={
              owlState === "idle" || owlState === "welcoming"
                ? "curious"
                : owlState
            }
            size={72}
            showCaption={false}
            evolutionStage={companion?.evolution_stage ?? "hatchling"}
            outfitColor={colors.dreamLavender}
            companionVariant={companion?.companion_id ?? "owl"}
          />          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.heading,
                fontSize: 18,
              }}
            >
              Nest shop
            </Text>
            <Text
              style={{
                marginTop: 4,
                color: colors.softTerracotta,
                fontFamily: fonts.bodySemibold,
                fontSize: 14,
              }}
            >
              {progress?.coins ?? 0} coins
            </Text>
          </View>
        </View>
      </SoftCard>

      <View className="mb-4 flex-row flex-wrap">
        {(
          [
            ["featured", "Featured"],
            ["outfit", "Outfits"],
            ["accessory", "Accessories"],
            ["environment", "Environments"],
            ["owned", "Owned"],
          ] as const
        ).map(([key, label]) => (
          <Chip
            key={key}
            label={label}
            selected={tab === key}
            onPress={() => setTab(key)}
          />
        ))}
      </View>

      {visible.length === 0 ? (
        <EmptyState
          title={tab === "owned" ? "Empty satchel" : "Quiet aisle"}
          body={
            tab === "owned"
              ? "Earn coins from habits and focus, then buy something cozy for the nest."
              : "Nothing in this aisle right now."
          }
          owlState="curious"
        />
      ) : (
        visible.map((item) => (
          <ShopItemCard
            key={item.id}
            item={item}
            owned={ownedIds.has(item.id)}
            equipped={isEquipped(item)}
            busy={busyId === item.id}
            onPurchase={() => handlePurchase(item)}
            onEquip={() => handleEquip(item)}
          />
        ))
      )}
    </Screen>
  );
}
