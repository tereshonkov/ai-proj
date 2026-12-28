import { readFileSync } from "node:fs";
import { z } from "zod";
import { preparePrompt } from "@/lib/rag/prepare-prompt";
import { getBot } from "@/lib/db/bot";
import { generateAiResponse } from "@/lib/ai/generate";
const mainSchema = z.object({
  botId: z.uuid(),
  filePath: z.string(),
});

type EvalAnswersQuestions = {
  question: string;
  mustInclude: string[];
  mustNotInclude: string[];
};

const normalize = (text: string): string => text.toLowerCase().replace(/\s/g, "");
function hasAll(answer: string, words: string[]): boolean {
  const normalizedAnswer = normalize(answer);
  return words.every((el) => normalizedAnswer.includes(normalize(el)));
}
function hasAny(answer: string, words: string[]): boolean {
  const normalizedAnswer = normalize(answer);
  return words.some((el) => normalizedAnswer.includes(normalize(el)));
}

async function main() {
  const [botArg, path] = process.argv.slice(2);
  const validated = mainSchema.safeParse({ botId: botArg, filePath: path });

  if (!validated.success) {
    throw new Error("botId and filePath are important! Usage: eval-search.ts <botId> <filePath>");
  }
  const { botId, filePath } = validated.data;

  const bot = await getBot(botId);
  if (!bot) {
    throw new Error(`Bot ${botId} not found`);
  }

  const file = readFileSync(filePath, "utf-8");
  const questions: EvalAnswersQuestions[] = JSON.parse(file);
  let passed = 0;
  for (const [i, question] of questions.entries()) {
    const prompt = await preparePrompt(bot, question.question);
    const result = generateAiResponse(
      [{ role: "user", content: question.question }],
      prompt,
      async () => {},
      async () => {}
    );
    const answer = await result.text;
    const isPassed =
      hasAll(answer, question.mustInclude) && !hasAny(answer, question.mustNotInclude);
    if (isPassed) {
      passed++;
      console.log(`✓ ${i + 1}. ${question.question}`);
    } else {
      console.log(`✗ ${i + 1}. ${question.question}\n${answer}`);
    }
  }
  console.log(`Пройдено ${passed} из ${questions.length}`);
}

main();
