import { Button, Screen } from "@/components/ui";
import { useChatMutations, useConversations } from "@/features/chat/hooks";
import { colors, fonts } from "@/theme";
import { useRouter } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";

export default function ConversationHistoryScreen() {
  const router = useRouter();
  const { data: conversations = [] } = useConversations();
  const { archive, createConversation } = useChatMutations();

  return (
    <Screen scroll>
      <Button
        title="New conversation"
        onPress={async () => {
          const conv = await createConversation.mutateAsync();
          router.push({
            pathname: "/companion/chat",
            params: { conversationId: conv.id },
          });
        }}
        loading={createConversation.isPending}
      />

      <View className="mt-5">
        {conversations.length === 0 ? (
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
              No chats yet. Start from the Companion tab.
            </Text>
          </View>
        ) : (
          conversations.map((conv) => (
            <Pressable
              key={conv.id}
              onPress={() =>
                router.push({
                  pathname: "/companion/chat",
                  params: { conversationId: conv.id },
                })
              }
              onLongPress={() =>
                Alert.alert("Archive conversation?", conv.title, [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Archive",
                    style: "destructive",
                    onPress: () => archive.mutateAsync(conv.id),
                  },
                ])
              }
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
                {conv.title}
              </Text>
              <Text
                className="mt-1"
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.body,
                  fontSize: 12,
                  opacity: 0.7,
                }}
              >
                {new Date(conv.updated_at).toLocaleString()} · long-press to
                archive
              </Text>
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}
