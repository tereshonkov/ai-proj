import type { WidgetMessageMetadata } from "@/types/chat";
import type { UIMessage } from "ai";
/**
 * Временное приветствие. На шаге 9 будет задаваться из настроек бота
 */
export const initialMessages: UIMessage<WidgetMessageMetadata>[] = [
  {
    id: "1",
    role: "assistant",
    parts: [{ type: "text", text: "Здравствуйте! Чем могу помочь?" }],
  },
];
