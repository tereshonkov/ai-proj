import "server-only";
import { modelClaude } from "@/lib/ai/model";

export const aiConfig = {
  model: modelClaude,
  maxOutputTokens: 500,
  maxMessages: 20,
  providerOptions: {
    anthropic: {
      effort: "low",
    },
  },
};
