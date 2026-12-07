import { Button, Screen } from "@/components/ui";
import { ErrorBanner, LoadingBlock } from "@/components/ui/StateViews";
import { AnimatedOwl } from "@/features/companion/components/AnimatedOwl";
import { useCompanion } from "@/features/companion/hooks";
import {
  useCompanionCatalogue,
  useSetCompanion,
} from "@/features/companions/hooks";
import { colors, fonts } from "@/theme";
import { Alert, Text, View } from "react-native";

export default function CompanionsScreen() {
  const { data: active } = useCompanion();
  const { catalogue, unlocked, level } = useCompanionCatalogue();
  const setCompanion = useSetCompanion();
  const unlockedIds = new Set((unlocked.data ?? []).map((c) => c.id));

  return (
    <Screen scroll>
      <Text
        className="mb-4"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.85,
        }}
      >
        Switch companions when unlocked by level. Same calm voice — different
        cozy look. You are level {level}.
      </Text>

      {catalogue.isLoading ? <LoadingBlock /> : null}
      {catalogue.isError ? (
        <ErrorBanner
          message="Could not load companions."
          onRetry={() => catalogue.refetch()}
        />
      ) : null}

      {(catalogue.data ?? []).map((character) => {
        const open = unlockedIds.has(character.id);
        const selected = active?.companion_id === character.id;
        return (
          <View
            key={character.id}
            className="mb-4 items-center rounded-3xl p-4"
            style={{
              backgroundColor: selected
                ? `${character.accent_color}55`
                : colors.softSand,
            }}
          >
            <AnimatedOwl
              state={selected ? "greeting" : "idle"}
              companionVariant={character.id}
              companionEmoji={character.emoji}
              outfitColor={character.accent_color}
              size={96}
            />
            <Text
              className="mt-2"
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.bodySemibold,
                fontSize: 16,
              }}
            >
              {character.name}
            </Text>
            <Text
              className="mb-3 text-center"
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.body,
                fontSize: 13,
                opacity: 0.8,
              }}
            >
              {character.tagline}
              {!open
                ? `\nUnlocks at level ${character.unlock_level}`
                : selected
                  ? "\nActive companion"
                  : ""}
            </Text>
            <Button
              title={selected ? "Selected" : open ? "Switch" : "Locked"}
              disabled={!open || selected || setCompanion.isPending}
              onPress={async () => {
                try {
                  await setCompanion.mutateAsync(character.id);
                } catch (error) {
                  Alert.alert(
                    "Could not switch",
                    error instanceof Error ? error.message : "Try again.",
                  );
                }
              }}
            />
          </View>
        );
      })}
    </Screen>
  );
}
