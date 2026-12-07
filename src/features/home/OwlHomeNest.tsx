import { Button, SoftCard } from "@/components/ui";
import {
  AnimatedOwl,
  type OwlState,
} from "@/features/companion/components/AnimatedOwl";
import { useEquippedCosmetics } from "@/features/companion/hooks";
import {
  useHomePlacements,
  usePlaceableDecor,
  usePlacementMutations,
} from "@/features/world/placementHooks";
import { useCurrentEnvironment } from "@/features/world/hooks";
import { colors, fonts, radii, shadows } from "@/theme";
import { Alert, Pressable, Text, View } from "react-native";

type OwlHomeNestProps = {
  nestColor: string;
  showDecorControls?: boolean;
  owlState?: OwlState;
};

export function OwlHomeNest({
  nestColor,
  showDecorControls = true,
  owlState = "welcoming",
}: OwlHomeNestProps) {
  const { companion, outfit, background } = useEquippedCosmetics();
  const { location } = useCurrentEnvironment();
  const { data: placements = [] } = useHomePlacements();
  const placeable = usePlaceableDecor();
  const { place, remove } = usePlacementMutations();
  const placedIds = new Set(placements.map((p) => p.item_id));

  return (
    <View
      style={{
        marginBottom: 20,
        overflow: "hidden",
        borderRadius: radii.xl,
        padding: 20,
        backgroundColor: nestColor,
        ...shadows.soft,
      }}
    >
      <Text
        style={{
          marginBottom: 12,
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodyMedium,
          fontSize: 13,
          opacity: 0.8,
        }}
      >
        {location?.name ?? "Nest Clearing"}
        {outfit?.name ? ` · ${outfit.name}` : ""}
        {background?.name ? ` · ${background.name}` : ""}
      </Text>

      <View
        style={{
          position: "relative",
          marginBottom: 12,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radii.xl,
          paddingHorizontal: 16,
          paddingVertical: 24,
          backgroundColor: `${colors.warmIvory}CC`,
          minHeight: 188,
        }}
      >
        {placements.map((placement) => (
          <Pressable
            key={placement.id}
            onLongPress={() => {
              Alert.alert("Remove decoration?", placement.item?.name ?? "Decor", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Remove",
                  style: "destructive",
                  onPress: () => remove.mutateAsync(placement.id),
                },
              ]);
            }}
            accessibilityLabel={`${placement.item?.name ?? "Decoration"} — long press to remove`}
            style={{
              position: "absolute",
              left: `${placement.position_x * 100}%`,
              top: `${placement.position_y * 100}%`,
              marginLeft: -14,
              marginTop: -14,
              zIndex: 2,
            }}
          >
            <View
              style={{
                height: 28,
                width: 28,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 14,
                backgroundColor: placement.item?.accent_color ?? colors.sage,
              }}
            >
              <Text style={{ fontSize: 12 }}>✦</Text>
            </View>
          </Pressable>
        ))}
        <AnimatedOwl
          state={owlState}
          evolutionStage={companion?.evolution_stage ?? "hatchling"}
          outfitColor={outfit?.accent_color ?? colors.dreamLavender}
          companionVariant={companion?.companion_id ?? "owl"}
          size={118}
          showCaption
        />
      </View>

      {showDecorControls ? (
        <View>
          <Text
            style={{
              marginBottom: 8,
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.bodySemibold,
              fontSize: 13,
            }}
          >
            Nest decorations
          </Text>
          {placeable.length === 0 ? (
            <SoftCard tone="ivory" style={{ paddingVertical: 10 }}>
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.body,
                  fontSize: 12,
                  opacity: 0.75,
                }}
              >
                Buy accessories in the shop, then place them here.
              </Text>
            </SoftCard>
          ) : (
            placeable.slice(0, 3).map((item) => {
              const isPlaced = placedIds.has(item.id);
              return (
                <View key={item.id} style={{ marginBottom: 8 }}>
                  <Button
                    title={
                      isPlaced ? `${item.name} · placed` : `Place ${item.name}`
                    }
                    variant={isPlaced ? "ghost" : "secondary"}
                    disabled={isPlaced || place.isPending}
                    onPress={async () => {
                      try {
                        await place.mutateAsync(item.id);
                      } catch (error) {
                        Alert.alert(
                          "Could not place",
                          error instanceof Error
                            ? error.message
                            : "Own the item first.",
                        );
                      }
                    }}
                  />
                </View>
              );
            })
          )}
          {placements.length > 0 ? (
            <Text
              style={{
                marginTop: 4,
                color: colors.mistyBlue,
                fontFamily: fonts.body,
                fontSize: 11,
              }}
            >
              Long-press a ✦ on the nest to remove it.
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
