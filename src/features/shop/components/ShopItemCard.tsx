import { Button } from "@/components/ui";
import type { ShopItem } from "@/lib/supabase";
import { colors, fonts } from "@/theme";
import { Text, View } from "react-native";

type ShopItemCardProps = {
  item: ShopItem;
  owned: boolean;
  equipped: boolean;
  busy?: boolean;
  onPurchase: () => void;
  onEquip: () => void;
};

export function ShopItemCard({
  item,
  owned,
  equipped,
  busy,
  onPurchase,
  onEquip,
}: ShopItemCardProps) {
  return (
    <View
      className="mb-3 rounded-3xl p-4"
      style={{ backgroundColor: colors.softSand }}
    >
      <View className="mb-3 flex-row items-center gap-3">
        <View
          className="h-12 w-12 items-center justify-center rounded-2xl"
          style={{ backgroundColor: item.accent_color }}
        >
          <Text style={{ fontSize: 20 }}>✦</Text>
        </View>
        <View className="flex-1">
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.bodySemibold,
              fontSize: 16,
            }}
          >
            {item.name}
          </Text>
          <Text
            className="mt-0.5"
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.body,
              fontSize: 13,
              opacity: 0.75,
            }}
          >
            {item.description}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center justify-between">
        <Text
          style={{
            color: colors.softTerracotta,
            fontFamily: fonts.bodySemibold,
            fontSize: 15,
          }}
        >
          {item.price_coins} coins
        </Text>
        {owned ? (
          <Button
            title={equipped ? "Equipped" : "Equip"}
            variant={equipped ? "ghost" : "secondary"}
            disabled={equipped || busy}
            onPress={onEquip}
            loading={busy}
          />
        ) : (
          <Button
            title="Buy"
            variant="warm"
            onPress={onPurchase}
            loading={busy}
            disabled={busy}
          />
        )}
      </View>
    </View>
  );
}
