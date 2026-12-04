import "server-only";
import type { ModelMessage } from "ai";
import { aiConfig } from "./config";
/**
 * Готовит историю диалога для модели.
 *
 * Оставляет последние aiConfig.maxMessages сообщений и срезает начало до первого
 * сообщения user: после обрезки история может начаться с ответа бота.
 *
 * Ожидает:
 * - роли только user и assistant (гарантирует база и проверка в getConversationMessages);
 * - последнее сообщение от user (его добавляет роут перед вызовом).
 *
 * wasTruncated = true, если модель не увидит начало разговора.
 */
export function prepareContext(messages: ModelMessage[]): {
  messages: ModelMessage[];
  wasTruncated: boolean;
} {
  const lastMessages = messages.slice(-aiConfig.maxMessages);
  const index = lastMessages.findIndex((el) => el.role === "user");
  const result = index > 0 ? lastMessages.slice(index) : [...lastMessages];
  const wasTruncated = messages.length > aiConfig.maxMessages;

  return {
    messages: result,
    wasTruncated,
  };
}
