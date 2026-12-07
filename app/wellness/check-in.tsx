import { Button, Screen, TextField } from "@/components/ui";
import { MOOD_OPTIONS, type MoodId } from "@/features/wellness/moods";
import { useWellnessMutations } from "@/features/wellness/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

export default function MoodCheckInScreen() {
  const router = useRouter();
  const { checkIn } = useWellnessMutations();
  const [mood, setMood] = useState<MoodId | null>(null);
  const [reflection, setReflection] = useState("");

  async function submit(skipped = false) {
    if (!skipped && !mood) {
      Alert.alert("Pick a mood", "Or skip — check-ins are always optional.");
      return;
    }
    try {
      await checkIn.mutateAsync({
        mood: skipped ? "okay" : mood!,
        reflection: skipped ? undefined : reflection,
        skipped,
      });
      Alert.alert(
        skipped ? "Skipped" : "Saved",
        skipped
          ? "No problem — come back whenever you like."
          : "Private to you. Mood never awards XP or coins.",
      );
      router.back();
    } catch (error) {
      Alert.alert(
        "Could not save",
        error instanceof Error ? error.message : "Try again.",
      );
    }
  }

  return (
    <Screen scroll>
      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 15,
          lineHeight: 22,
          opacity: 0.85,
        }}
      >
        Optional and private. Nothing here is scored or shared with the owl.
      </Text>

      <View className="mb-5 gap-2">
        {MOOD_OPTIONS.map((option) => {
          const selected = mood === option.id;
          return (
            <Pressable
              key={option.id}
              onPress={() => setMood(option.id)}
              className="rounded-3xl px-4 py-3.5"
              style={{
                backgroundColor: selected ? option.accent : colors.softSand,
              }}
            >
              <Text
                style={{
                  color: selected ? colors.warmIvory : colors.deepCharcoalPlum,
                  fontFamily: fonts.bodySemibold,
                  fontSize: 16,
                }}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TextField
        label="Optional reflection"
        placeholder="A sentence is enough…"
        value={reflection}
        onChangeText={setReflection}
        multiline
        style={{ minHeight: 96, textAlignVertical: "top" }}
      />

      <View className="gap-3">
        <Button
          title="Save check-in"
          onPress={() => submit(false)}
          loading={checkIn.isPending}
        />
        <Button
          title="Skip for now"
          variant="ghost"
          onPress={() => submit(true)}
          disabled={checkIn.isPending}
        />
      </View>
    </Screen>
  );
}
