import "server-only";
import { generateText } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { serverEnv } from "@/env/server";
import { modelClaude } from "@/lib/ai/model";

const anthropic = createAnthropic({
  apiKey: serverEnv.ANTHROPIC_API_KEY,
});

export async function getAIResponse(textInput: string) {
  const { text, usage, finishReason } = await generateText({
    model: anthropic(modelClaude),
    prompt: textInput,
    system:
      "Ты — AI-консультант мебельной компании T-Mebel. Отвечай коротко на языке, на котором к тебе обратились, вежливо и понятно. Помогай посетителям с вопросами о шкафах и мебели. Не указывай никаких цен, сроков, скидок и условий, которых нет в предоставленных материалах. Если чего-то не знаешь, скажи, что готов связать с менеджером для дальнейшей консультации. Не придумывай информацию, если её нет в предоставленных материалах. Если вопрос не относится к мебели, вежливо сообщи, что ты можешь помочь только с вопросами о мебели.",
    maxOutputTokens: 500,
    providerOptions: {
      anthropic: {
        effort: "low",
      },
    },
  });

  if (finishReason === "length") {
    console.warn("[AI] Response truncated", {
      finishReason,
      usage,
    });
  }

  return { text, usage, finishReason };
}
