import { Button, Screen, TextField } from "@/components/ui";
import { useJournalEntries } from "@/features/wellness/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

export default function JournalListScreen() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const { data: entries = [], isLoading } = useJournalEntries(search);

  return (
    <Screen scroll>
      <TextField
        label="Search"
        placeholder="Title, body, or tag…"
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
      />

      <Button
        title="New entry"
        onPress={() => router.push("/wellness/journal-new")}
      />

      <View className="mt-5">
        {isLoading ? (
          <Text style={{ fontFamily: fonts.body, color: colors.deepCharcoalPlum }}>
            Loading…
          </Text>
        ) : entries.length === 0 ? (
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
              Your journal is private — never sent to the owl or used for rewards.
            </Text>
          </View>
        ) : (
          entries.map((entry) => (
            <Pressable
              key={entry.id}
              onPress={() => router.push(`/wellness/journal/${entry.id}`)}
              className="mb-3 rounded-3xl p-4"
              style={{ backgroundColor: colors.softSand }}
            >
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.bodySemibold,
                  fontSize: 16,
                }}
              >
                {entry.title.trim() || "Untitled"}
              </Text>
              <Text
                className="mt-1"
                numberOfLines={2}
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.body,
                  fontSize: 14,
                  opacity: 0.8,
                }}
              >
                {entry.body || "Empty entry"}
              </Text>
              {entry.tags?.length ? (
                <Text
                  className="mt-2"
                  style={{
                    color: colors.mistyBlue,
                    fontFamily: fonts.bodyMedium,
                    fontSize: 12,
                  }}
                >
                  {entry.tags.join(" · ")}
                </Text>
              ) : null}
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}
