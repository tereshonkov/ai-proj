import "server-only";
import { createUIMessageStreamResponse, toUIMessageStream } from "ai";
import type { generateAiResponse } from "@/lib/ai/generate";

type AiResult = Awaited<ReturnType<typeof generateAiResponse>>;

/**
 * Превращает поток модели в HTTP-ответ для виджета.
 *
 * Убирает служебные события провайдера (custom), чтобы клиент не видел модель, id и usage.
 */

export function createStreamResponseToClient(
  stream: AiResult["stream"],
  errorCode: string
): Response {
  const uiStream = toUIMessageStream({
    stream,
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
