import { Button, Screen, TextField } from "@/components/ui";
import { useChatMutations, useMemories } from "@/features/chat/hooks";
import { colors, fonts } from "@/theme";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function MemoriesScreen() {
  const { data: memories = [] } = useMemories();
  const { approveMemory, deleteMemory, createMemory } = useChatMutations();
  const [draft, setDraft] = useState("");

  async function onCreate() {
    try {
      await createMemory.mutateAsync(draft);
      setDraft("");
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
        className="mb-4"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.body,
          fontSize: 14,
          lineHeight: 21,
          opacity: 0.85,
        }}
      >
        Only memories you approve are shared with the owl. Delete anytime.
      </Text>

      <TextField
        label="Add approved memory"
        placeholder="I prefer short evening study blocks"
        value={draft}
        onChangeText={setDraft}
      />
      <Button
        title="Save memory"
        onPress={onCreate}
        loading={createMemory.isPending}
        disabled={!draft.trim()}
      />

      <View className="mt-6">
        {memories.length === 0 ? (
          <View
            className="rounded-3xl p-5"
            style={{ backgroundColor: colors.softSand }}
          >
            <Text
              style={{
                color: colors.deepCharcoalPlum,
                fontFamily: fonts.body,
                fontSize: 15,
              }}
            >
              No memories yet. Ask the owl to “remember that…” or add one above.
            </Text>
          </View>
        ) : (
          memories.map((memory) => (
            <View
              key={memory.id}
              className="mb-3 rounded-3xl p-4"
              style={{ backgroundColor: colors.softSand }}
            >
              <Text
                style={{
                  color: colors.mistyBlue,
                  fontFamily: fonts.bodySemibold,
                  fontSize: 12,
                }}
              >
                {memory.user_approved ? "Approved" : "Pending approval"}
              </Text>
              <Text
                className="mt-2"
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.body,
                  fontSize: 15,
                  lineHeight: 22,
                }}
              >
                {memory.content}
              </Text>
              <View className="mt-3 flex-row gap-2">
                {!memory.user_approved ? (
                  <View className="flex-1">
                    <Button
                      title="Approve"
                      variant="secondary"
                      onPress={() => approveMemory.mutateAsync(memory.id)}
                    />
                  </View>
                ) : null}
                <View className="flex-1">
                  <Button
                    title="Delete"
                    variant="ghost"
                    onPress={() =>
                      Alert.alert("Delete memory?", undefined, [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Delete",
                          style: "destructive",
                          onPress: () => deleteMemory.mutateAsync(memory.id),
                        },
                      ])
                    }
                  />
                </View>
              </View>
            </View>
          ))
        )}
      </View>
    </Screen>
  );
}
