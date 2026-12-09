import { z } from "zod";
import type { WidgetMessageMetadata } from "@/types/chat";
import type { UIMessage } from "ai";
import { parseErrorCode } from "@/lib/errors/get-error";
import { ERROR_CODES } from "@/lib/errors/error-codes";

const messageSchema = z.object({
  id: z.uuid(),
  role: z.enum(["assistant", "user"]),
  content: z.string(),
});

const messagesSchema = z.array(messageSchema);

const responseSchema = z.object({
  messages: messagesSchema,
});

type HistoryResult =
  | { status: "OK"; messages: UIMessage<WidgetMessageMetadata>[] }
  | { status: "INVALID_SESSION" }
  | { status: "ERROR" };

export async function fetchHistory(
  botId: string,
  session: WidgetMessageMetadata
): Promise<HistoryResult> {
  try {
    const res = await fetch(`/api/bots/${botId}/conversations/${session.conversationId}`, {
      method: "GET",
      headers: {
        "x-visitor-token": session.visitorToken,
      },
    });

    if (!res.ok) {
      const body = await res.text();
      const code = parseErrorCode(body);

      if (code === ERROR_CODES.INVALID_SESSION) {
        return { status: "INVALID_SESSION" };
      }

      return { status: "ERROR" };
    }

    const data = await res.json();

    const validation = responseSchema.safeParse(data);
    if (!validation.success) {
      console.warn("[Widget] Invalid conversation history response:", validation.error);
      return { status: "ERROR" };
    }

    const { messages } = validation.data;
    const packed = messages.map(
      (el) =>
        ({
          id: el.id,
          role: el.role,
          parts: [{ type: "text", text: el.content }],
        }) satisfies UIMessage<WidgetMessageMetadata>
    );

    return { status: "OK", messages: packed };
  } catch (error) {
    console.warn("[Widget] Failed to load conversation history:", error);
    return { status: "ERROR" };
  }
}
