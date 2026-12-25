import { embedTexts } from "@/lib/ai/embed";
import { MatchedChunk, searchChunks } from "@/lib/db/search";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { MATCH_COUNT, MIN_SIMILARITY } from "@/lib/rag/config";

const mainSchema = z.object({
  botId: z.uuid(),
  filePath: z.string(),
});

type ExpectedSection = {
  title: string;
  header: string;
};

type EvalQuestion = {
  kind: string;
  question: string;
  expected: ExpectedSection[];
};

function isExpected(chunk: MatchedChunk, expected: ExpectedSection[]): boolean {
  return expected.some((el) => chunk.title === el.title && chunk.header === el.header);
}

async function main() {
  const [bot, path] = process.argv.slice(2);
  const validated = mainSchema.safeParse({ botId: bot, filePath: path });

  if (!validated.success) {
    throw new Error("botId and filePath are important! Usage: eval-search.ts <botId> <filePath>");
  }
  const { botId, filePath } = validated.data;

  const file = readFileSync(filePath, "utf-8");
  const questions: EvalQuestion[] = JSON.parse(file);

  const vectors = await embedTexts(questions.map((item) => item.question));
  let found = 0;

  for (const [i, question] of questions.entries()) {
    const chunks = await searchChunks(botId, vectors[i], MATCH_COUNT);
    const filteredChunks = chunks.filter((el) => el.similarity > MIN_SIMILARITY);
    const index = filteredChunks.findIndex((el) => isExpected(el, question.expected));
    if (index === -1) {
      console.log(`✗ ${question.question}`);
    } else {
      found++;
      console.log(`✓ ${index + 1} место: ${question.question}`);
    }
  }
  console.log(`Найдено ${found} из ${questions.length}`);
}

main();
