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

  for (const [i, question] of questions.entries()) {
    const prompt = await preparePrompt(bot, question.question);
    const result = generateAiResponse(
      [{ role: "user", content: question.question }],
      prompt,
      async () => {},
      async () => {}
    );
    const answer = await result.text;
    console.log(`\n=== ${i + 1}. ${question.question}\n${answer}\n`);
  }
}

main();
