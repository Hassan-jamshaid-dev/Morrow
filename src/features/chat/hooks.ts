import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "@/features/auth/hooks/useAuth";
import { AnalyticsEvents } from "@/lib/analytics";
import { readJson, writeJson } from "@/lib/storage";

import * as api from "./api";

export function useConversations() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["conversations", user?.id],
    queryFn: () => api.listConversations(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useMessages(conversationId?: string | null) {
  return useQuery({
    queryKey: ["messages", conversationId],
    queryFn: () => api.listMessages(conversationId!),
    enabled: Boolean(conversationId),
  });
}

export function useMemories() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["memories", user?.id],
    queryFn: () => api.listMemories(user!.id),
    enabled: Boolean(user?.id),
  });
}

export function useChatMutations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return {
    send: useMutation({
      mutationFn: api.sendCompanionChat,
      onSuccess: async (result) => {
        queryClient.invalidateQueries({ queryKey: ["conversations"] });
        queryClient.invalidateQueries({
          queryKey: ["messages", result.conversation_id],
        });
        if (result.proposed_memory) {
          queryClient.invalidateQueries({ queryKey: ["memories"] });
        }
        const seen = await readJson<boolean>("morrow-first-chat");
        if (!seen) {
          AnalyticsEvents.firstChat();
          await writeJson("morrow-first-chat", true);
        }
      },
    }),
    createConversation: useMutation({
      mutationFn: () => api.createConversation(user!.id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["conversations"] });
      },
    }),
    archive: useMutation({
      mutationFn: (id: string) => api.archiveConversation(id, user!.id),
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["conversations"] });
      },
    }),
    approveMemory: useMutation({
      mutationFn: api.approveMemory,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["memories"] });
      },
    }),
    deleteMemory: useMutation({
      mutationFn: api.deleteMemory,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["memories"] });
      },
    }),
    createMemory: useMutation({
      mutationFn: api.createMemory,
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["memories"] });
      },
    }),
  };
}
