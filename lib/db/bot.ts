import "server-only";
import type { Tables } from "@/types/database";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function getBot(botId: string): Promise<Tables<"bots"> | null> {
  const { data, error } = await supabaseAdmin
    .from("bots")
    .select("*")
    .eq("id", botId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch bot ${botId}`, { cause: error });
  }

  return data;
}

export async function createConversation(botId: string): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .insert({ bot_id: botId })
    .select("id")
    .single();
  if (error) {
    throw new Error(`Failed to create conversation for bot ${botId}`, {
      cause: error,
    });
  }
  return data.id;
}

export async function getConversationMessages(
  botId: string,
  conversationId: string
): Promise<Tables<"messages">[] | null> {
  const conv = await getConversation(botId, conversationId);

  if (conv === null) {
    return null;
  }

  const { data, error } = await supabaseAdmin
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch messages for conversation ${conversationId}`, {
      cause: error,
    });
  }

  return data;
}

export async function saveMessage(
  botId: string,
  conversationId: string,
  role: "user" | "assistant",
  content: string
): Promise<void> {
  const conv = await getConversation(botId, conversationId);
  if (conv === null) {
    throw new Error(`Failed to find conversation ${conversationId} for bot ${botId}`);
  }
  const { error } = await supabaseAdmin.from("messages").insert({
    conversation_id: conversationId,
    role,
    content,
  });

  if (error) {
    throw new Error(`Failed to save message to conversation ${conversationId}`, { cause: error });
  }
}

export async function getConversation(
  botId: string,
  conversationId: string
): Promise<Tables<"conversations"> | null> {
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .select("*")
    .eq("id", conversationId)
    .eq("bot_id", botId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch conversation ${conversationId} for bot ${botId}`, {
      cause: error,
    });
  }

  return data;
}
