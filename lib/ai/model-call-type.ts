export type ModelCallStats = {
  model: string;
  finishReason: string;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
  ttftMs: number | null;
  durationMs: number;
  answerSaved: boolean;
  purpose: "answer" | "rewrite";
};
