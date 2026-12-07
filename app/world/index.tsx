import { Button, Chip, PressableScale, Screen, SoftCard } from "@/components/ui";
import { usePlayerProgress } from "@/features/progress/hooks";
import { AmbientSky } from "@/features/world/AmbientSky";
import {
  useWorldCatalog,
  useWorldMutations,
  useWorldProgress,
} from "@/features/world/hooks";
import { colors, fonts, radii, shadows } from "@/theme";
import { useMemo, useState } from "react";
import { Alert, Text, View } from "react-native";

export default function WorldMapScreen() {
  const { data: progress } = usePlayerProgress();
  const { worlds, locations } = useWorldCatalog();
  const { worldUnlocks, locationUnlocks, state } = useWorldProgress();
  const { setLocation, setWorld } = useWorldMutations();
  const [selectedWorld, setSelectedWorld] = useState<string | null>(null);

  const unlockedWorlds = useMemo(
    () => new Set(worldUnlocks.data?.map((row) => row.world_id) ?? []),
    [worldUnlocks.data],
  );
  const unlockedLocations = useMemo(
    () => new Set(locationUnlocks.data?.map((row) => row.location_id) ?? []),
    [locationUnlocks.data],
  );

  const activeWorld =
    selectedWorld ??
    state.data?.current_world_id ??
    worlds.data?.[0]?.id ??
    "willow_vale";

  const worldLocations =
    locations.data?.filter((loc) => loc.world_id === activeWorld) ?? [];

  async function onSelectLocation(id: string, locked: boolean, unlockLevel: number) {
    if (locked) {
      Alert.alert(
        "Still exploring",
        `Unlocks at level ${unlockLevel}. Keep going — nothing is lost for resting.`,
      );
      return;
    }
    try {
      await setLocation.mutateAsync(id);
      Alert.alert("Home updated", "Your owl nest moved to this place.");
    } catch (error) {
      Alert.alert(
        "Could not travel",
        error instanceof Error ? error.message : "Try again.",
      );
    }
  }

  async function onSelectWorld(id: string, locked: boolean, unlockLevel: number) {
    setSelectedWorld(id);
    if (locked) {
      Alert.alert(
        "World locked",
        `Starfall Ridge opens at level ${unlockLevel}. Your current nest stays cozy.`,
      );
      return;
    }
    try {
      await setWorld.mutateAsync(id);
    } catch (error) {
      Alert.alert(
        "Could not switch world",
        error instanceof Error ? error.message : "Try again.",
      );
    }
  }

  return (
    <Screen scroll>
      <View style={{ position: "relative", marginBottom: 8, minHeight: 36 }}>
        <AmbientSky />
      </View>

      <Text
        style={{
          marginBottom: 16,
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.85,
        }}
      >
        Level {progress?.level ?? 1}. Unlocks never revoke, and places never fade
        from inactivity.
      </Text>

      <View style={{ marginBottom: 16, flexDirection: "row", flexWrap: "wrap" }}>
        {(worlds.data ?? []).map((world) => {
          const locked = !unlockedWorlds.has(world.id);
          return (
            <Chip
              key={world.id}
              label={locked ? `${world.name} · Lv ${world.unlock_level}` : world.name}
              selected={activeWorld === world.id}
              onPress={() => onSelectWorld(world.id, locked, world.unlock_level)}
            />
          );
        })}
      </View>

      <View
        style={{
          marginBottom: 8,
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
        }}
      >
        {worldLocations.map((loc) => {
          const locked = !unlockedLocations.has(loc.id);
          const current = state.data?.current_location_id === loc.id;
          return (
            <PressableScale
              key={loc.id}
              onPress={() => onSelectLocation(loc.id, locked, loc.unlock_level)}
              scaleTo={0.97}
              style={{
                width: "48%",
                marginBottom: 12,
                minHeight: 140,
                borderRadius: radii.xl,
                padding: 16,
                backgroundColor: locked ? colors.softSand : loc.accent_color,
                opacity: locked ? 0.55 : 1,
                borderWidth: current ? 2 : 0,
                borderColor: colors.dreamLavender,
                ...(current ? shadows.lift : shadows.soft),
              }}
            >
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodySemibold,
                  fontSize: 15,
                }}
              >
                {loc.name}
              </Text>
              <Text
                style={{
                  marginTop: 8,
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.body,
                  fontSize: 12,
                  lineHeight: 17,
                  opacity: 0.8,
                }}
              >
                {locked
                  ? `Locked · level ${loc.unlock_level}`
                  : current
                    ? "Current home"
                    : loc.description}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      <SoftCard tone="mist" style={{ marginBottom: 12 }}>
        <Text
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 13,
            lineHeight: 19,
          }}
        >
          Travel here to change your owl’s nest. Decorations follow the current
          location.
        </Text>
      </SoftCard>

      <Button
        title="Refresh map"
        variant="ghost"
        onPress={() => {
          worldUnlocks.refetch();
          locationUnlocks.refetch();
          state.refetch();
        }}
      />
    </Screen>
  );
}
