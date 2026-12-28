import "server-only";
import type { Database } from "@/types/database";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { toSafeDbError } from "@/lib/db/error";
export type MatchedChunk = Database["public"]["Functions"]["match_chunks"]["Returns"][number];

export async function searchChunks(
  botId: string,
  embedding: number[],
  matchCount: number
): Promise<MatchedChunk[]> {
  const { data, error } = await supabaseAdmin.rpc("match_chunks", {
    p_bot_id: botId,
    p_embedding: JSON.stringify(embedding),
    p_match_count: matchCount,
  });

  if (error) {
    throw new Error(`Failed to search chunks for bot ${botId}`, {
      cause: toSafeDbError(error),
    });
  }
  return data;
}
