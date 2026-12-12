import "server-only";
import type { Tables } from "@/types/database";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getConversation } from "@/lib/db/conversation";
import { toSafeDbError } from "@/lib/db/error";

type StoredMessage = Omit<Tables<"messages">, "role"> & {
  role: "user" | "assistant";
};

function isValidMessage(el: Tables<"messages">): el is StoredMessage {
  return el.role === "user" || el.role === "assistant";
}

export async function getConversationMessages(
  botId: string,
  conversationId: string
): Promise<StoredMessage[] | null> {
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
      cause: toSafeDbError(error),
    });
  }

  if (!data.every(isValidMessage)) {
    throw new Error("Invalid message role in database");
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
    throw new Error(`Failed to save message to conversation ${conversationId}`, {
      cause: toSafeDbError(error),
    });
  }
}
