import { z } from "zod";
import { MAX_MESSAGE_LENGTH } from "@/lib/constants";

export const chatSchema = z.object({
  botId: z.uuid(),
  conversationId: z.uuid().optional(),
  message: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
});

export type ChatInput = z.infer<typeof chatSchema>;
