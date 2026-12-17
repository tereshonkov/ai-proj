import "server-only";
import { serverEnv } from "@/env/server";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";

const CHAT_MODEL_ID = "claude-haiku-5-5";
export const EMBEDDING_MODEL_ID = "text-embedding-3-small";

const anthropic = createAnthropic({
  apiKey: serverEnv.ANTHROPIC_API_KEY,
});

const openai = createOpenAI({
  apiKey: serverEnv.OPENAI_API_KEY,
});

export const embeddingModel = openai.embeddingModel(EMBEDDING_MODEL_ID);
export const chatModel = anthropic(CHAT_MODEL_ID);
