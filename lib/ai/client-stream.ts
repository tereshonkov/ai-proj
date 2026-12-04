import "server-only";
import { createUIMessageStreamResponse, toUIMessageStream } from "ai";
import type { generateAiResponse } from "@/lib/ai/generate";
import type { ChatMetadata } from "@/types/chat";

type AiResult = Awaited<ReturnType<typeof generateAiResponse>>;

/**
 * Превращает поток модели в HTTP-ответ для виджета.
 *
 * Убирает служебные события провайдера (custom), чтобы клиент не видел модель, id и usage.
 *
 * Если переданы metadata, они уходят клиенту в начале ответа (message.metadata).
 */

export function createStreamResponseToClient(
  stream: AiResult["stream"],
  errorCode: string,
  metadata?: ChatMetadata
): Response {
  const uiStream = toUIMessageStream({
    stream,
    messageMetadata: ({ part }) => {
      if (part.type === "start" && metadata) {
        return metadata;
      }
    },
    onError: () => errorCode,
  });

  const filteredStream = uiStream.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        if (chunk.type === "custom") {
          return;
        }
        controller.enqueue(chunk);
      },
    })
  );

  return createUIMessageStreamResponse({
    stream: filteredStream,
  });
}
