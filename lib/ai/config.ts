import "server-only";
import { chatModel } from "@/lib/ai/model";

export const aiConfig = {
  model: chatModel,
  pricing: {
    inputUsdPerMillion: 0.1,
    outputUsdPerMillion: 0.5,
    cacheReadUsdPerMillion: 0.01,
    cacheWriteUsdPerMillion: 0.125,
  },
  maxOutputTokens: 500,
  maxMessages: 20,
  providerOptions: {
    anthropic: {
      effort: "low",
    },
  },
};
