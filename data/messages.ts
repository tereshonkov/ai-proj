import type { Message } from "@/types/chat";
/**
 * Временное приветствие. На шаге 9 будет задаваться из настроек бота
 */
export const initialMessages: Message[] = [
  {
    id: "1",
    role: "assistant",
    parts: [{ type: "text", text: "Здравствуйте! Чем могу помочь?" }],
  },
];
