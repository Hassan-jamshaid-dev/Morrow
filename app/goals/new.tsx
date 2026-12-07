import { Button, Chip, Screen, TextField } from "@/components/ui";
import { useGoalMutations } from "@/features/goals/hooks";
import type { Goal } from "@/lib/supabase";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";

export default function NewGoalScreen() {
  const router = useRouter();
  const { create } = useGoalMutations();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [cadence, setCadence] = useState<Goal["cadence"]>("daily");
  const [target, setTarget] = useState("1");

  async function onCreate() {
    if (!title.trim()) {
      Alert.alert("Add a title", "Goals need a short name.");
      return;
    }
    try {
      await create.mutateAsync({
        title,
        description,
        cadence,
        targetCount: Math.max(1, Number(target) || 1),
      });
      router.back();
    } catch (error) {
      Alert.alert(
        "Could not create",
        error instanceof Error ? error.message : "Try again.",
      );
    }
  }

  return (
    <Screen scroll>
      <TextField label="Title" value={title} onChangeText={setTitle} />
      <TextField
        label="Notes"
        value={description}
        onChangeText={setDescription}
        multiline
        style={{ minHeight: 90, textAlignVertical: "top" }}
      />
      <View className="mb-3 flex-row flex-wrap">
        {(["daily", "weekly", "monthly"] as const).map((key) => (
          <Chip
            key={key}
            label={key}
            selected={cadence === key}
            onPress={() => setCadence(key)}
          />
        ))}
      </View>
      <TextField
        label="Target count per period"
        value={target}
        onChangeText={setTarget}
        keyboardType="number-pad"
      />
      <Button title="Create goal" onPress={onCreate} loading={create.isPending} />
    </Screen>
  );
}
