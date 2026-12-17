import "server-only";
import { embedMany } from "ai";
import { embeddingModel } from "@/lib/ai/model";

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const { embeddings, usage } = await embedMany({
    model: embeddingModel,
    values: texts,
  });
  console.log(usage.tokens);
  return embeddings;
}
