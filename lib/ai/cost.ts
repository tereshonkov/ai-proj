import type { aiConfig } from "@/lib/ai/config";
import type { LanguageModelUsage } from "ai";

export function calculateCostUsd(
  usage: LanguageModelUsage,
  pricing: typeof aiConfig.pricing
): number | null {
  if (usage.inputTokens !== undefined && usage.outputTokens !== undefined) {
    const cacheRead = usage.inputTokenDetails.cacheReadTokens ?? 0;
    const cacheWrite = usage.inputTokenDetails.cacheWriteTokens ?? 0;
    const regular = usage.inputTokens - cacheRead - cacheWrite;
    const sum =
      regular * pricing.inputUsdPerMillion +
      cacheRead * pricing.cacheReadUsdPerMillion +
      cacheWrite * pricing.cacheWriteUsdPerMillion +
      usage.outputTokens * pricing.outputUsdPerMillion;
    return sum / 1000000;
  }
  return null;
}
