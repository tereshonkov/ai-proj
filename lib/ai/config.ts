import "server-only";
import { modelClaude } from "@/lib/ai/model";

export const aiConfig = {
  model: modelClaude,
  pricing: { inputUsdPerMillion: 0.1, outputUsdPerMillion: 0.5 },
  maxOutputTokens: 500,
  maxMessages: 20,
  providerOptions: {
    anthropic: {
      effort: "low",
    },
  },
};
