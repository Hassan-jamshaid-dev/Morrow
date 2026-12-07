import { Button, Chip, Screen, TextField } from "@/components/ui";
import { useChatMutations, useMessages } from "@/features/chat/hooks";
import { AnimatedOwl } from "@/features/companion/components/AnimatedOwl";
import type { OwlState } from "@/features/companion/components/AnimatedOwl";
import { useEquippedCosmetics } from "@/features/companion/hooks";
import { startListeningOnce } from "@/features/voice/stt";
import { useVoicePrefs } from "@/features/voice/store";
import { speakCompanionReply, stopSpeaking } from "@/features/voice/tts";
import { colors, fonts } from "@/theme";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

const SUGGESTED = [
  "Help me prioritise tonight's study",
  "I feel stuck — soft pep talk?",
  "Draft a 3-day revision plan",
  "Remember that I prefer morning focus blocks",
];

export default function CompanionChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ conversationId?: string }>();
  const { companion, outfit, background } = useEquippedCosmetics();
  const { send, approveMemory } = useChatMutations();
  const { ttsEnabled, setTtsEnabled } = useVoicePrefs();
  const [conversationId, setConversationId] = useState<string | null>(
    typeof params.conversationId === "string" ? params.conversationId : null,
  );
  const { data: messages = [], refetch } = useMessages(conversationId);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [listening, setListening] = useState(false);
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const owlState: OwlState = pending
    ? "thinking"
    : listening
      ? "listening"
      : draft.trim()
        ? "listening"
        : messages.length > 0
          ? "speaking"
          : "greeting";

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages.length, pending]);

  useEffect(() => {
    return () => {
      stopSpeaking().catch(() => undefined);
    };
  }, []);

  async function submit(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    setPending(true);
    setDraft("");
    try {
      const result = await send.mutateAsync({
        message,
        conversationId,
      });
      setConversationId(result.conversation_id);
      await refetch();
      if (ttsEnabled && result.assistant_message?.content) {
        await speakCompanionReply(result.assistant_message.content);
      }
      if (result.proposed_memory) {
        Alert.alert("Remember this?", result.proposed_memory.content, [
          { text: "Not now", style: "cancel" },
          {
            text: "Approve",
            onPress: () =>
              approveMemory.mutateAsync(result.proposed_memory!.id),
          },
        ]);
      }
    } catch (error) {
      Alert.alert(
        "Companion unavailable",
        error instanceof Error
          ? error.message
          : "The AI service is unavailable. Check the FastAPI configuration and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  async function onMic() {
    setListening(true);
    try {
      const result = await startListeningOnce();
      if (result.transcript) {
        setDraft(result.transcript);
      } else if (result.message) {
        Alert.alert("Voice input", result.message);
      }
    } finally {
      setListening(false);
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1"
      style={{ backgroundColor: colors.warmIvory }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={88}
    >
      <Screen style={{ flex: 1 }}>
        <View
          className="mb-3 items-center rounded-3xl px-4 py-4"
          style={{
            backgroundColor: background?.accent_color ?? colors.softSand,
          }}
        >
          <AnimatedOwl
            state={owlState}
            evolutionStage={companion?.evolution_stage ?? "hatchling"}
            outfitColor={outfit?.accent_color ?? colors.dreamLavender}
            companionVariant={companion?.companion_id ?? "owl"}
            size={88}
            showCaption={false}
          />
          <Pressable
            onPress={() => setTtsEnabled(!ttsEnabled)}
            accessibilityRole="switch"
            accessibilityState={{ checked: ttsEnabled }}
            accessibilityLabel="Read replies aloud"
            className="mt-2 rounded-full px-3 py-1.5"
            style={{
              backgroundColor: ttsEnabled
                ? colors.dreamLavender
                : colors.warmIvory,
            }}
          >
            <Text
              style={{
                color: ttsEnabled ? colors.warmIvory : colors.deepCharcoalPlum,
                fontFamily: fonts.bodyMedium,
                fontSize: 12,
              }}
            >
              Read aloud · {ttsEnabled ? "On" : "Off"}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          {messages.length === 0 && !pending ? (
            <View
              className="mb-3 rounded-3xl p-4"
              style={{ backgroundColor: colors.softSand }}
            >
              <Text
                style={{
                  color: colors.deepCharcoalPlum,
                  fontFamily: fonts.body,
                  fontSize: 14,
                  lineHeight: 21,
                }}
              >
                Ask about studying, planning drafts, or a gentle check-in. Audio
                never goes to the AI — only transcribed text through companion-chat.
              </Text>
              <View className="mt-3 flex-row flex-wrap">
                {SUGGESTED.map((prompt) => (
                  <Chip
                    key={prompt}
                    label={prompt}
                    onPress={() => submit(prompt)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {messages.map((msg) => (
            <View
              key={msg.id}
              className="mb-2 max-w-[92%] rounded-3xl px-4 py-3"
              style={{
                alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                backgroundColor:
                  msg.role === "user" ? colors.dreamLavender : colors.softSand,
              }}
            >
              <Text
                style={{
                  color:
                    msg.role === "user"
                      ? colors.warmIvory
                      : colors.deepCharcoalPlum,
                  fontFamily: fonts.body,
                  fontSize: 15,
                  lineHeight: 22,
                }}
              >
                {msg.content}
              </Text>
            </View>
          ))}

          {pending ? (
            <Text
              style={{
                color: colors.mistyBlue,
                fontFamily: fonts.bodyMedium,
                fontSize: 13,
              }}
            >
              Thinking…
            </Text>
          ) : null}
        </ScrollView>

        <View className="pt-2">
          <TextField
            label="Message"
            value={draft}
            onChangeText={setDraft}
            placeholder="Say something gentle…"
            editable={!pending}
            onSubmitEditing={() => submit(draft)}
          />
          <View className="mb-2 flex-row gap-2">
            <View className="flex-1">
              <Button
                title="Send"
                onPress={() => submit(draft)}
                loading={pending}
                disabled={!draft.trim()}
              />
            </View>
            <View className="flex-1">
              <Button
                title={listening ? "Listening…" : "Mic"}
                variant="secondary"
                onPress={onMic}
                disabled={pending || listening}
                accessibilityLabel="Dictate message"
              />
            </View>
          </View>
          <Button
            title="Memories"
            variant="ghost"
            onPress={() => router.push("/companion/memories")}
          />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
