import { NextResponse } from "next/server";
import { checkSupabaseHealth } from "@/lib/db/health";

export async function GET() {
  try {
    const { success } = await checkSupabaseHealth();

    if (!success) {
      return NextResponse.json(
        {
          time: new Date().toISOString(),
          status: "error",
          error: "Supabase health check failed",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({ time: new Date().toISOString(), status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("Supabase health check failed: 503 Service Unavailable", error);

    return NextResponse.json({ time: new Date().toISOString(), status: "error" }, { status: 503 });
  }
}
