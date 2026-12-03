import "server-only";
import type { Tables } from "@/types/database";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getConversation } from "@/lib/db/conversation";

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
