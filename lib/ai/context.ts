import type { UIMessage, ModelMessage } from "ai";
import { convertToModelMessages } from "ai";

export async function prepareContext(messages: UIMessage[]): Promise<{
  messages: ModelMessage[];
  wasTruncated: boolean;
}> {
  const MAX_MESSAGES = 20;
  const lastMessages = messages.slice(-MAX_MESSAGES);
  const converted = await convertToModelMessages(lastMessages);
  const wasTruncated = messages.length > MAX_MESSAGES;

  return {
    messages: converted,
    wasTruncated,
  };
}
