import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Tables } from "@/types/database";
import { generateVisitorToken, hashVisitorToken } from "@/lib/crypto/token";
import { toSafeDbError } from "@/lib/db/error";

type CreateConversationResult = {
  conversationId: string;
  visitorToken: string;
};

export async function createConversation(botId: string): Promise<CreateConversationResult> {
  const visitorToken = generateVisitorToken();
  const visitorTokenHash = hashVisitorToken(visitorToken);

  const { data, error } = await supabaseAdmin
    .from("conversations")
    .insert({ bot_id: botId, visitor_token_hash: visitorTokenHash })
    .select("id")
    .single();
  if (error) {
    throw new Error(`Failed to create conversation for bot ${botId}`, {
      cause: toSafeDbError(error),
    });
  }
  return { conversationId: data.id, visitorToken };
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
      cause: toSafeDbError(error),
    });
  }

  return data;
}

export async function verifyVisitorToken(
  botId: string,
  conversationId: string,
  visitorToken: string
): Promise<boolean> {
  const visitorTokenHash = hashVisitorToken(visitorToken);
  const { data, error } = await supabaseAdmin
    .from("conversations")
    .select("id")
    .eq("id", conversationId)
    .eq("visitor_token_hash", visitorTokenHash)
    .eq("bot_id", botId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to verify visitor token for conversation ${conversationId}`, {
      cause: toSafeDbError(error),
    });
  }

  return data !== null;
}
