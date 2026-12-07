import {
  supabase,
  type CompanionMemory,
  type Conversation,
  type Message,
} from "@/lib/supabase";

export async function listConversations(
  userId: string,
): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .eq("user_id", userId)
    .eq("archived", false)
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createConversation(
  userId: string,
  title = "Chat with owl",
): Promise<Conversation> {
  const { data, error } = await supabase
    .from("conversations")
    .insert({ user_id: userId, title })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function archiveConversation(id: string, userId: string) {
  const { error } = await supabase
    .from("conversations")
    .update({ archived: true })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function listMessages(
  conversationId: string,
): Promise<Message[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function sendCompanionChat(input: {
  message: string;
  conversationId?: string | null;
}) {
  type ChatResponse = {
    conversation_id: string;
    user_message: Message;
    assistant_message: Message;
    proposed_memory: { id: string; content: string } | null;
    safety: { distress: boolean; refuse_harmful: boolean };
    xp_awarded: number;
    coins_awarded: number;
    error?: string;
  };
  const { data, error } = await supabase.functions.invoke<ChatResponse>("companion-chat", {
    body: {
      message: input.message,
      conversation_id: input.conversationId ?? null,
    },
  });

  if (error) {
    const withContext = error as {
      message?: string;
      context?: Response;
    };
    if (withContext.context && typeof withContext.context.json === "function") {
      try {
        const payload = (await withContext.context.json()) as {
          error?: string;
        };
        if (payload?.error) {
          throw new Error(payload.error);
        }
      } catch (inner) {
        if (inner instanceof Error && inner.message !== error.message) {
          throw inner;
        }
      }
    }
    throw new Error(error.message || "Companion chat unavailable");
  }

  if (data?.error) {
    throw new Error(String(data.error));
  }

  return data;
}

export async function listMemories(userId: string): Promise<CompanionMemory[]> {
  const { data, error } = await supabase
    .from("companion_memories")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function approveMemory(id: string): Promise<CompanionMemory> {
  const { data, error } = await supabase.rpc<CompanionMemory>("approve_companion_memory", {
    p_memory_id: id,
  });
  if (error) throw error;
  return data;
}

export async function deleteMemory(id: string) {
  const { error } = await supabase.rpc("delete_companion_memory", {
    p_memory_id: id,
  });
  if (error) throw error;
}

export async function createMemory(content: string): Promise<CompanionMemory> {
  const { data, error } = await supabase.rpc<CompanionMemory>("create_companion_memory", {
    p_content: content,
  });
  if (error) throw error;
  return data;
}

export async function generateStudyPlan(goal?: string, days?: number) {
  const { data, error } = await supabase.functions.invoke("generate-study-plan", {
    body: { goal, days },
  });
  if (error) throw error;
  return data;
}

export async function generateHabitSuggestions(focus?: string) {
  const { data, error } = await supabase.functions.invoke(
    "generate-habit-suggestions",
    { body: { focus } },
  );
  if (error) throw error;
  return data;
}
