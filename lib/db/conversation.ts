import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Tables } from "@/types/database";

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
