import "server-only";
import { generateText, type ModelMessage } from "ai";
import { aiConfig } from "@/lib/ai/config";

const REWRITE_RULES = `Ты готовишь поисковый запрос. Тебе дают диалог посетителя (user) с ботом (assistant).
Перепиши последнюю реплику посетителя в один самостоятельный вопрос, понятный без остального диалога.
- Замени «это», «он», «такой» и подобные слова тем, о чём шла речь.
- Если последняя реплика понятна сама по себе, верни её без изменений.
- Если это благодарность, приветствие или прощание, верни её без изменений и не превращай в вопрос.
- Если это согласие на предложение бота («да», «расскажите»), напиши вопрос о том, что бот предложил.
- Не отвечай на вопрос и ничего не добавляй от себя.
- Сохрани язык посетителя.
- Верни только текст вопроса, без кавычек и пояснений.`;

export async function rewriteQuestion(messages: ModelMessage[]): Promise<string> {
  const recentMessages = messages.slice(-6);
  const transcript = recentMessages.map((el) => `${el.role}: ${el.content}`).join("\n\n");
  const { model, maxOutputTokens, providerOptions } = aiConfig;
  const { text } = await generateText({
    model,
    maxOutputTokens,
    providerOptions,
    instructions: REWRITE_RULES,
    prompt: transcript,
  });
  return text;
}
