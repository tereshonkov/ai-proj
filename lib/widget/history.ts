import { z } from "zod";
import type { WidgetMessageMetadata } from "@/types/chat";
import type { UIMessage } from "ai";

const messageSchema = z.object({
  id: z.uuid(),
  role: z.enum(["assistant", "user"]),
  content: z.string(),
});

const messagesSchema = z.array(messageSchema);

const responseSchema = z.object({
  messages: messagesSchema,
});

export async function fetchHistory(
  botId: string,
  session: WidgetMessageMetadata
): Promise<UIMessage<WidgetMessageMetadata>[] | null> {
  const res = await fetch(`/api/bots/${botId}/conversations/${session.conversationId}`, {
    method: "GET",
    headers: {
      "x-visitor-token": session.visitorToken,
    },
  });
  if (!res.ok) {
    return null;
  }
  const data = await res.json();
  const validation = responseSchema.safeParse(data);
  if (!validation.success) {
    console.warn("Invalid conversation history response:", validation.error);
    return null;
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
  return packed;
}
