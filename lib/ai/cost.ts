export function calculateCostUsd(
  inputTokens: number | undefined,
  outputTokens: number | undefined,
  pricing: { inputUsdPerMillion: number; outputUsdPerMillion: number }
): number | null {
  if (inputTokens !== undefined && outputTokens !== undefined) {
    return (
      (inputTokens * pricing.inputUsdPerMillion) / 1_000_000 +
      (outputTokens * pricing.outputUsdPerMillion) / 1_000_000
    );
  }
  return null;
}
