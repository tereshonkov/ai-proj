import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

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
