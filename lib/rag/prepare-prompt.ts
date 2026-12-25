import { embedTexts } from "@/lib/ai/embed";
import { searchChunks } from "@/lib/db/search";
import { buildSystemPrompt } from "@/lib/ai/prompt";
import { MATCH_COUNT, MIN_SIMILARITY } from "@/lib/rag/config";
import type { Tables } from "@/types/database";

export async function preparePrompt(bot: Tables<"bots">, searchQuery: string): Promise<string> {
  const [questionVector] = await embedTexts([searchQuery]);
  const chunks = await searchChunks(bot.id, questionVector, MATCH_COUNT);
  for (const chunk of chunks) {
    console.log(
      `[RAG]: \n Header: ${chunk.header} \n, Title: ${chunk.title} \n,  Similariti: ${chunk.similarity}`
    );
  }
  const filteredChunks = chunks.filter((el) => el.similarity > MIN_SIMILARITY);
  const prompt = buildSystemPrompt({
    instructions: bot.instructions,
    facts: bot.facts,
    chunks: filteredChunks,
  });
  return prompt;
}
