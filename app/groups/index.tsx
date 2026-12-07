import { Button, Screen, TextField } from "@/components/ui";
import { EmptyState, ErrorBanner, LoadingBlock } from "@/components/ui/StateViews";
import { useGroupMutations, useMyGroups } from "@/features/groups/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

export default function GroupsScreen() {
  const router = useRouter();
  const { data: groups = [], isLoading, isError, refetch } = useMyGroups();
  const { create, join } = useGroupMutations();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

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
        Private groups share task titles and due dates only — never journals,
        moods, or AI chat. No wellbeing leaderboards.
      </Text>

      <TextField
        label="New group name"
        value={name}
        onChangeText={setName}
        placeholder="Night study circle"
      />
      <Button
        title="Create group"
        onPress={async () => {
          try {
            const result = await create.mutateAsync(name.trim());
            Alert.alert(
              "Group created",
              `Invite code: ${result.invite_code}`,
              [
                {
                  text: "Open",
                  onPress: () => router.push(`/groups/${result.group.id}`),
                },
              ],
            );
            setName("");
          } catch (error) {
            Alert.alert(
              "Could not create",
              error instanceof Error ? error.message : "Try again.",
            );
          }
        }}
        loading={create.isPending}
      />

      <View className="mt-4" />
      <TextField
        label="Join with invite code"
        value={code}
        onChangeText={setCode}
        autoCapitalize="characters"
      />
      <Button
        title="Join group"
        variant="secondary"
        onPress={async () => {
          try {
            const group = await join.mutateAsync(code.trim());
            router.push(`/groups/${group.id}`);
            setCode("");
          } catch (error) {
            Alert.alert(
              "Could not join",
              error instanceof Error ? error.message : "Check the code.",
            );
          }
        }}
        loading={join.isPending}
      />

      <Text
        className="mb-3 mt-6"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.heading,
          fontSize: 18,
        }}
      >
        Your groups
      </Text>
      {isLoading ? <LoadingBlock /> : null}
      {isError ? (
        <ErrorBanner message="Could not load groups." onRetry={() => refetch()} />
      ) : null}
      {!isLoading && groups.length === 0 ? (
        <EmptyState
          title="No groups yet"
          body="Create a private circle or join with a code from a friend."
        />
      ) : null}
      {groups.map((group) => (
        <Pressable
          key={group.id}
          onPress={() => router.push(`/groups/${group.id}`)}
          className="mb-3 rounded-3xl p-4"
          style={{ backgroundColor: colors.softSand }}
          accessibilityLabel={`Open ${group.name}`}
        >
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.bodySemibold,
              fontSize: 16,
            }}
          >
            {group.name}
          </Text>
          <Text
            style={{
              color: colors.mistyBlue,
              fontFamily: fonts.body,
              fontSize: 12,
            }}
          >
            Code {group.invite_code}
          </Text>
        </Pressable>
      ))}
    </Screen>
  );
}
