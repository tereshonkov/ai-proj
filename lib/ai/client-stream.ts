import "server-only";
import { createUIMessageStreamResponse, toUIMessageStream } from "ai";
import type { generateAiResponse } from "@/lib/ai/generate";

type AiResult = Awaited<ReturnType<typeof generateAiResponse>>;

/**
 * Превращает поток модели в HTTP-ответ для виджета.
 *
 * Убирает служебные события провайдера (custom), чтобы клиент не видел модель, id и usage.
 * Ошибку посреди потока пишет в лог и отдаёт в поток errorCode:
 * статус 200 к этому моменту уже ушёл, поменять его нельзя.
 *
 * errorCode — технический код, а не текст для посетителя. Текст ошибки показывает клиент.
 */

export function createStreamResponseToClient(
  stream: AiResult["stream"],
  errorMessage: string
): Response {
  const uiStream = toUIMessageStream({
    stream,
    onError: (error) => {
      console.error("[AI Stream Error]:", error);
      return errorMessage;
    },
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
