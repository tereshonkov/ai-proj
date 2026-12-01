import "server-only";
import type { UIMessage, ModelMessage } from "ai";
import { convertToModelMessages } from "ai";
import { aiConfig } from "./config";
/**
 * Ожидает историю, уже проверенную в /api/chat:
 * роли только user и assistant, последнее сообщение от user.
 */
export async function prepareContext(messages: UIMessage[]): Promise<{
  messages: ModelMessage[];
  wasTruncated: boolean;
}> {
  const lastMessages = messages.slice(-aiConfig.maxMessages);
  const index = lastMessages.findIndex((el) => el.role === "user");
  const result = index > 0 ? lastMessages.slice(index) : [...lastMessages];
  const converted = await convertToModelMessages(result);
  const wasTruncated = messages.length > aiConfig.maxMessages;

  return {
    messages: converted,
    wasTruncated,
  };
}
