import { Button, Screen, TextField } from "@/components/ui";
import { useDraftStore } from "@/features/offline/drafts";
import { useJournalEntry, useWellnessMutations } from "@/features/wellness/hooks";
import { colors, fonts } from "@/theme";
import { onlineManager } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Text, View } from "react-native";

type Props = { entryId?: string };

export function JournalEditor({ entryId }: Props) {
  const router = useRouter();
  const { data: existing } = useJournalEntry(entryId);
  const { saveJournal, deleteJournal, reflectionPrompt } = useWellnessMutations();
  const draftId = useMemo(
    () => `journal-${entryId ?? "new"}`,
    [entryId],
  );
  const upsertJournalDraft = useDraftStore((s) => s.upsertJournalDraft);
  const removeJournalDraft = useDraftStore((s) => s.removeJournalDraft);
  const existingDraft = useDraftStore((s) =>
    s.journalDrafts.find((d) => d.id === draftId),
  );

  const [title, setTitle] = useState(existingDraft?.title ?? "");
  const [body, setBody] = useState(existingDraft?.body ?? "");
  const [tagsText, setTagsText] = useState(existingDraft?.tagsText ?? "");
  const [promptHint, setPromptHint] = useState<string | null>(null);

  useEffect(() => {
    if (existing) {
      setTitle(existing.title);
      setBody(existing.body);
      setTagsText((existing.tags ?? []).join(", "));
    }
  }, [existing]);

  useEffect(() => {
    if (!title.trim() && !body.trim() && !tagsText.trim()) return;
    const t = setTimeout(() => {
      upsertJournalDraft({ id: draftId, title, body, tagsText });
    }, 450);
    return () => clearTimeout(t);
  }, [body, draftId, tagsText, title, upsertJournalDraft]);

  async function onSave() {
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

    upsertJournalDraft({ id: draftId, title, body, tagsText });

    if (!onlineManager.isOnline()) {
      Alert.alert(
        "Draft saved on device",
        "Journal stays private and local until you are online — then tap Save again. Mood/journal text never syncs to analytics.",
      );
      return;
    }

    try {
      await saveJournal.mutateAsync({
        id: entryId,
        title,
        body,
        tags,
      });
      removeJournalDraft(draftId);
      router.back();
    } catch (error) {
      Alert.alert(
        "Save failed",
        error instanceof Error
          ? `${error.message} Draft kept on device.`
          : "Draft kept on device.",
      );
    }
  }

  async function onDelete() {
    if (!entryId) return;
    Alert.alert("Delete entry?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteJournal.mutateAsync(entryId);
          removeJournalDraft(draftId);
          router.back();
        },
      },
    ]);
  }

  async function onSuggestPrompt() {
    try {
      const result = await reflectionPrompt.mutateAsync("gentle journal");
      setPromptHint(result.draft.prompt);
      if (result.warning) {
        Alert.alert("Using offline prompt", result.warning);
      }
    } catch (error) {
      Alert.alert(
        "Prompt unavailable",
        error instanceof Error
          ? error.message
          : "AI is not configured yet. You can still write freely.",
      );
    }
  }

  return (
    <Screen scroll>
      {existingDraft && !existing ? (
        <Text
          className="mb-3"
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.body,
            fontSize: 12,
          }}
        >
          Restored local draft · auto-saves while you write
        </Text>
      ) : null}
      <TextField label="Title" value={title} onChangeText={setTitle} />
      <TextField
        label="Tags (comma-separated)"
        value={tagsText}
        onChangeText={setTagsText}
        autoCapitalize="none"
      />
      <TextField
        label="Body"
        value={body}
        onChangeText={setBody}
        multiline
        style={{ minHeight: 180, textAlignVertical: "top" }}
      />

      {promptHint ? (
        <View
          className="mb-4 rounded-3xl p-4"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text
            style={{
              color: colors.mistyBlue,
              fontFamily: fonts.bodySemibold,
              fontSize: 12,
            }}
          >
            Suggested prompt (draft — your words only)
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
            {promptHint}
          </Text>
          <View className="mt-3">
            <Button
              title="Insert into body"
              variant="secondary"
              onPress={() =>
                setBody((prev) =>
                  prev ? `${prev}\n\n${promptHint}` : promptHint,
                )
              }
            />
          </View>
        </View>
      ) : null}

      <View className="gap-3">
        <Button
          title="Suggest reflection prompt"
          variant="ghost"
          onPress={onSuggestPrompt}
          loading={reflectionPrompt.isPending}
        />
        <Button title="Save" onPress={onSave} loading={saveJournal.isPending} />
        {entryId ? (
          <Button title="Delete" variant="warm" onPress={onDelete} />
        ) : null}
      </View>
    </Screen>
  );
}
