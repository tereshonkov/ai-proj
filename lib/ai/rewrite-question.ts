import "server-only";
import { generateText, type ModelMessage } from "ai";
import { aiConfig } from "@/lib/ai/config";
import type { ModelCallStats } from "@/lib/ai/model-call-type";
import { calculateCostUsd } from "@/lib/ai/cost";

const REWRITE_RULES = `Ты готовишь поисковый запрос. Тебе дают диалог посетителя (user) с ботом (assistant).
Перепиши последнюю реплику посетителя в один самостоятельный вопрос, понятный без остального диалога.
- Замени «это», «он», «такой» и подобные слова тем, о чём шла речь.
- Если последняя реплика понятна сама по себе, верни её без изменений.
- Если это благодарность, приветствие или прощание, верни её без изменений и не превращай в вопрос.
- Если это согласие на предложение бота («да», «расскажите»), напиши вопрос о том, что бот предложил.
- Не отвечай на вопрос и ничего не добавляй от себя.
- Сохрани язык посетителя.
- Верни только текст вопроса, без кавычек и пояснений.`;

export async function rewriteQuestion(
  messages: ModelMessage[],
  handleModelCall: (stats: ModelCallStats) => Promise<void>
): Promise<string> {
  const startedAt = performance.now();
  const recentMessages = messages.slice(-6);
  const transcript = recentMessages.map((el) => `${el.role}: ${el.content}`).join("\n\n");
  const { model, maxOutputTokens, providerOptions } = aiConfig;
  try {
    const { text, finishReason, usage } = await generateText({
      model,
      maxOutputTokens,
      providerOptions,
      instructions: REWRITE_RULES,
      prompt: transcript,
    });

    const logs = {
      finishReason,
      outputTokens: usage.outputTokens,
      inputTokens: usage.inputTokens,
      totalTokens: usage.totalTokens,
    };
    const stats: ModelCallStats = {
      model: model.modelId,
      finishReason: finishReason,
      inputTokens: usage.inputTokens ?? null,
      outputTokens: usage.outputTokens ?? null,
      costUsd: calculateCostUsd(usage.inputTokens, usage.outputTokens, aiConfig.pricing),
      ttftMs: null,
      durationMs: Math.round(performance.now() - startedAt),
      answerSaved: false,
      purpose: "rewrite",
    };
    if (finishReason === "length") {
      console.warn("[AI] Rewrite truncated", logs);
    }
    console.log("[AI] Rewrite finished", logs);

    try {
      await handleModelCall(stats);
    } catch (saveError) {
      console.error("[AI] Failed to save model call stats:", saveError);
    }
    return text;
  } catch (error) {
    const stats: ModelCallStats = {
      model: model.modelId,
      finishReason: "error",
      inputTokens: null,
      outputTokens: null,
      costUsd: null,
      ttftMs: null,
      durationMs: Math.round(performance.now() - startedAt),
      answerSaved: false,
      purpose: "rewrite",
    };
    try {
      await handleModelCall(stats);
    } catch (saveError) {
      console.error("[AI] Failed to save model call stats:", saveError);
    }
    throw error;
  }
}
