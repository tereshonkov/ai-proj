import { z } from "zod";

export const conversationParamsSchema = z.object({
  conversationId: z.uuid(),
  botId: z.uuid(),
});

export type ConversationInput = z.infer<typeof conversationParamsSchema>;
