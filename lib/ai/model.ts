import "server-only";
import { serverEnv } from "@/env/server";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";

const modelId = "claude-haiku-5-5";
const openAiId = "text-embedding-3-small";

const anthropic = createAnthropic({
  apiKey: serverEnv.ANTHROPIC_API_KEY,
});

const openai = createOpenAI({
  apiKey: serverEnv.OPENAI_API_KEY,
});

export const modelOpenAi = openai.embeddingModel(openAiId);
export const modelClaude = anthropic(modelId);
