import { ERROR_CODES } from "@/lib/errors/error-codes";
import { NextResponse } from "next/server";
import { conversationParamsSchema } from "@/lib/validation/conversation";
import { verifyVisitorToken } from "@/lib/db/conversation";
import { getConversationMessages } from "@/lib/db/message";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ botId: string; conversationId: string }> }
) {
  try {
    if (process.env.VERCEL_ENV === "production") {
      return NextResponse.json(
        { code: ERROR_CODES.NOT_FOUND, error: "Not found" },
        { status: 404 }
      );
    }

    const rawParams = await params;

    const validation = conversationParamsSchema.safeParse(rawParams);

    if (!validation.success) {
      console.warn("[Conversation] Validation failed:", validation.error.issues);
      return NextResponse.json(
        { code: ERROR_CODES.VALIDATION_ERROR, error: "Invalid request data" },
        { status: 400 }
      );
    }

    const { conversationId, botId } = validation.data;

    const token = request.headers.get("x-visitor-token");

    if (!token) {
      return NextResponse.json(
        { code: ERROR_CODES.INVALID_SESSION, error: "Missing visitor token" },
        { status: 400 }
      );
    }

    const isValidToken = await verifyVisitorToken(botId, conversationId, token);

    if (!isValidToken) {
      return NextResponse.json(
        { code: ERROR_CODES.INVALID_SESSION, error: "Not found" },
        { status: 404 }
      );
    }

    const storedMessages = await getConversationMessages(botId, conversationId);

    if (storedMessages === null) {
      throw new Error(`Conversation ${conversationId} not found for bot ${botId}`);
    }
    const messages = storedMessages.map((el) => ({
      id: el.id,
      role: el.role,
      content: el.content,
    }));

    return NextResponse.json(
      { messages },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    console.error("[Conversation] error:", error);

    return NextResponse.json(
      { code: ERROR_CODES.INTERNAL_ERROR, error: "Internal server error" },
      { status: 500 }
    );
  }
}
