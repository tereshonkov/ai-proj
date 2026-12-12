import "server-only";
import type { TablesInsert } from "@/types/database";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { toSafeDbError } from "@/lib/db/error";

export async function saveModelCall(call: TablesInsert<"model_calls">): Promise<void> {
  const { error } = await supabaseAdmin.from("model_calls").insert(call);

  if (error) {
    throw new Error(`Failed to save model call for bot ${call.bot_id}`, {
      cause: toSafeDbError(error),
    });
  }
}
