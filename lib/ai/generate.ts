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
    onEnd: async ({ text, finishReason, usage }) => {
      const logs = {
        finishReason,
        outputTokens: usage.outputTokens,
        inputTokens: usage.inputTokens,
        totalTokens: usage.totalTokens,
      };
      if (finishReason === "length") {
        console.warn("[AI] Response truncated", logs);
      }
      console.log("[AI] Response finished", logs);
      if (prepared.wasTruncated) {
        console.warn("[AI] Conversation history truncated");
      }
      if (text.trim()) {
        try {
          await handleFinish(text);
        } catch (error) {
          console.error("[AI] Failed to save assistant message:", error);
        }
      }
    },
    onError: ({ error }) => {
      console.error("[AI] Stream error:", error);
    },
  });
}
