import "server-only";
import { type ModelMessage, streamText } from "ai";
import { prepareContext } from "@/lib/ai/context";
import { aiConfig } from "@/lib/ai/config";
import type { ModelCallStats } from "@/lib/ai/model-call-type";
import { calculateCostUsd } from "@/lib/ai/cost";
import { toSafeModelError } from "@/lib/ai/error";
import { SystemPrompt } from "@/lib/ai/prompt";

type StreamTextResultType = ReturnType<typeof streamText>;

export function generateAiResponse(
  messages: ModelMessage[],
  prompt: SystemPrompt,
  handleFinish: (text: string) => Promise<void>,
  handleModelCall: (stats: ModelCallStats) => Promise<void>
): StreamTextResultType {
  const { model, maxOutputTokens, providerOptions } = aiConfig;
  const prepared = prepareContext(messages);
  const startedAt = performance.now();
  let firstTextAt: number | undefined;
  function getTimings(): { ttftMs: number | null; durationMs: number } {
    const ttftMs: number | null =
      firstTextAt !== undefined ? Math.round(firstTextAt - startedAt) : null;
    const durationMs = Math.round(performance.now() - startedAt);
    return {
      ttftMs,
      durationMs,
    };
  }

  return streamText({
    model,
    messages: prepared.messages,
    instructions: [
      {
        role: "system",
        content: prompt.staticPart,
        providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
      },
      { role: "system", content: prompt.dynamicPart },
    ],
    maxOutputTokens,
    providerOptions,
    onChunk: ({ chunk }) => {
      if (chunk.type === "text-delta" && firstTextAt === undefined) {
        firstTextAt = performance.now();
      }
    },
    onEnd: async ({ text, finishReason, usage }) => {
      const logs = {
        finishReason,
        outputTokens: usage.outputTokens,
        inputTokens: usage.inputTokens,
        totalTokens: usage.totalTokens,
        cacheReadTokens: usage.inputTokenDetails.cacheReadTokens,
        cacheWriteTokens: usage.inputTokenDetails.cacheWriteTokens,
      };
      const stats: ModelCallStats = {
        model: model.modelId,
        finishReason: finishReason,
        inputTokens: usage.inputTokens ?? null,
        outputTokens: usage.outputTokens ?? null,
        costUsd: calculateCostUsd(usage.inputTokens, usage.outputTokens, aiConfig.pricing),
        ...getTimings(),
        answerSaved: false,
        purpose: "answer",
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
          stats.answerSaved = true;
        } catch (error) {
          console.error("[AI] Failed to save assistant message:", error);
        }
      }
      try {
        await handleModelCall(stats);
      } catch (saveError) {
        console.error("[AI] Failed to save model call stats:", saveError);
      }
    },
    onError: async ({ error }) => {
      const stats: ModelCallStats = {
        model: model.modelId,
        finishReason: "error",
        inputTokens: null,
        outputTokens: null,
        costUsd: null,
        ...getTimings(),
        answerSaved: false,
        purpose: "answer",
      };
      console.error("[AI] Stream error:", toSafeModelError(error));
      try {
        await handleModelCall(stats);
      } catch (saveError) {
        console.error("[AI] Failed to save model call stats:", saveError);
      }
    },
  });
}
