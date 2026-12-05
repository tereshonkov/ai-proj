import "server-only";
import type { ModelMessage } from "ai";
import { streamText } from "ai";
import { prepareContext } from "@/lib/ai/context";
import { aiConfig } from "@/lib/ai/config";

type StreamTextResultType = ReturnType<typeof streamText>;

export function generateAiResponse(
  messages: ModelMessage[],
  instructions: string,
  handleFinish: (text: string) => Promise<void>
): StreamTextResultType {
  const { model, maxOutputTokens, providerOptions } = aiConfig;
  const prepared = prepareContext(messages);
  return streamText({
    model,
    messages: prepared.messages,
    instructions,
    maxOutputTokens,
    providerOptions,
    onEnd: (result) => {
      const logs = {
        finishReason: result.finishReason,
        outputTokens: result.usage.outputTokens,
        inputTokens: result.usage.inputTokens,
        totalTokens: result.usage.totalTokens,
      };
      if (result.finishReason === "length") {
        console.warn("[AI] Response truncated", logs);
      }
      console.log("[AI] Response finished", logs);
      if (prepared.wasTruncated) {
        console.warn("[AI] Conversation history truncated");
      }
    },
    onError: ({ error }) => {
      console.error("[AI] Stream error:", error);
    },
    onFinish: async ({ text }) => {
      try {
        await handleFinish(text);
      } catch (error) {
        console.error("[AI] Failed to save assistant message:", error);
      }
    },
  });
}
