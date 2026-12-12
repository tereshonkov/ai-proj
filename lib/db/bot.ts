import "server-only";
import type { Tables } from "@/types/database";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { toSafeDbError } from "@/lib/db/error";

export async function getBot(botId: string): Promise<Tables<"bots"> | null> {
  const { data, error } = await supabaseAdmin
    .from("bots")
    .select("*")
    .eq("id", botId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch bot ${botId}`, { cause: toSafeDbError(error) });
  }

  return data;
}
