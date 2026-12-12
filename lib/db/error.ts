import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";

export function toSafeDbError(error: PostgrestError): { code: string; message: string } {
  return {
    code: error.code,
    message: error.message,
  };
}
