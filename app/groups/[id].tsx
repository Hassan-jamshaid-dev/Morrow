import { Button, Screen, TextField } from "@/components/ui";
import { ErrorBanner, LoadingBlock } from "@/components/ui/StateViews";
import { useGroupDetail, useMyGroups } from "@/features/groups/hooks";
import { colors, fonts } from "@/theme";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, Text, View } from "react-native";

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: groups = [] } = useMyGroups();
  const group = useMemo(
    () => groups.find((g) => g.id === id),
    [groups, id],
  );
  const { members, tasks, createTask } = useGroupDetail(id);
  const [title, setTitle] = useState("");

  return (
    <Screen scroll>
      <Text
        className="mb-1"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.brand,
          fontSize: 28,
        }}
      >
        {group?.name ?? "Group"}
      </Text>
      {group ? (
        <Text
          className="mb-4"
          style={{
            color: colors.mistyBlue,
            fontFamily: fonts.bodyMedium,
            fontSize: 13,
          }}
        >
          Invite code {group.invite_code}
        </Text>
      ) : null}

      <Text
        className="mb-2"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodySemibold,
          fontSize: 15,
        }}
      >
        Members
      </Text>
      {members.isLoading ? <LoadingBlock label="Loading members…" /> : null}
      {members.isError ? (
        <ErrorBanner message="Members unavailable." onRetry={() => members.refetch()} />
      ) : null}
      {(members.data ?? []).map((member) => (
        <Text
          key={`${member.group_id}-${member.user_id}`}
          className="mb-1"
          style={{
            color: colors.deepCharcoalPlum,
            fontFamily: fonts.body,
            fontSize: 14,
          }}
        >
          {member.display_name}
          {member.role === "owner" ? " · owner" : ""}
        </Text>
      ))}

      <Text
        className="mb-2 mt-5"
        style={{
          color: colors.deepCharcoalPlum,
          fontFamily: fonts.bodySemibold,
          fontSize: 15,
        }}
      >
        Shared tasks (titles + due dates)
      </Text>
      <TextField
        label="Task title"
        value={title}
        onChangeText={setTitle}
        placeholder="Library review block"
      />
      <Button
        title="Add shared task"
        onPress={async () => {
          if (!title.trim()) return;
          try {
            await createTask.mutateAsync({ title });
            setTitle("");
          } catch (error) {
            Alert.alert(
              "Could not add",
              error instanceof Error ? error.message : "Try again.",
            );
          }
        }}
        loading={createTask.isPending}
      />

      {tasks.isLoading ? <LoadingBlock /> : null}
      {(tasks.data ?? []).map((task) => (
        <View
          key={task.id}
          className="mt-3 rounded-3xl p-4"
          style={{ backgroundColor: colors.softSand }}
        >
          <Text
            style={{
              color: colors.deepCharcoalPlum,
              fontFamily: fonts.bodyMedium,
              fontSize: 15,
            }}
          >
            {task.title}
          </Text>
          <Text
            style={{
              color: colors.mistyBlue,
              fontFamily: fonts.body,
              fontSize: 12,
            }}
          >
            {task.due_at
              ? `Due ${new Date(task.due_at).toLocaleString()}`
              : "No due date"}
          </Text>
        </View>
      ))}
    </Screen>
  );
}
