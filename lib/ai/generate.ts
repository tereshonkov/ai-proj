import "server-only";
import type { UIMessage } from "ai";
import { streamText } from "ai";
import { prepareContext } from "./context";
import { aiConfig } from "./config";

type StreamTextResultType = ReturnType<typeof streamText>;

export async function generateAiResponse(messages: UIMessage[]): Promise<StreamTextResultType> {
  const { model, maxOutputTokens, providerOptions, instructions } = aiConfig;
  const prepared = await prepareContext(messages);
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
  });
}
