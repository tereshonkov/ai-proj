import "server-only";
import { generateText } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { serverEnv } from "@/env/server";
import { modelClaude } from "@/lib/ai/model";

const anthropic = createAnthropic({
  apiKey: serverEnv.ANTHROPIC_API_KEY,
});

export async function getAIResponse(textInput: string) {
  const { text, usage } = await generateText({
    model: anthropic(modelClaude),
    prompt: textInput,
    system: `
      Ты — AI-консультант мебельной компании T-Mebel.
      Отвечай языке котором к тебе обратились, кратко, вежливо и понятно.
      Помогай посетителям с вопросами о шкафах и мебели.
    `,
    maxOutputTokens: 500,
  });
  return { text, usage };
}
