import "server-only";
import type { UIMessage, ModelMessage } from "ai";
import { convertToModelMessages } from "ai";
import { aiConfig } from "./config";

export async function prepareContext(messages: UIMessage[]): Promise<{
  messages: ModelMessage[];
  wasTruncated: boolean;
}> {
  const lastMessages = messages.slice(-aiConfig.maxMessages);
  //find index element by role.user, if index -1 in route.ts important!
  const index = lastMessages.findIndex((el) => el.role === "user");
  const result = index > 0 ? lastMessages.slice(index) : [...lastMessages];
  const converted = await convertToModelMessages(result);
  const wasTruncated = result.length < messages.length;

  return {
    messages: converted,
    wasTruncated,
  };
}
