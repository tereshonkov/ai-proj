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
