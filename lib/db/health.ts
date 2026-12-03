import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function checkSupabaseHealth(): Promise<{
  status: number;
  success: boolean;
  error: unknown;
}> {
  const { status, success, error } = await supabaseAdmin.getOpenApiSpec();
  if (!success) {
    console.error("Supabase health check failed: 503 Service Unavailable", {
      status,
      success,
      error,
    });
  }
  return { status, success, error };
}
