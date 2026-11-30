import "server-only";
import { serverEnv } from "@/env/server";
import { createAnthropic } from "@ai-sdk/anthropic";

const modelId = "claude-haiku-5-5";

const anthropic = createAnthropic({
  apiKey: serverEnv.ANTHROPIC_API_KEY,
});

export const modelClaude = anthropic(modelId);
