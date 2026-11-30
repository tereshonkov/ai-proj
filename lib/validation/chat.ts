import { z } from "zod";

const partsSchema = z.object({
  type: z.literal("text"),
  text: z.string().trim().min(1).max(2000),
});

const messageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["user", "assistant"]),
  parts: z.array(partsSchema).min(1),
});

const messagesSchema = z.array(messageSchema);

export const chatSchema = z.object({
  messages: messagesSchema.max(20).min(1),
});

export type ChatInput = z.infer<typeof chatSchema>;

export type Messages = z.infer<typeof messagesSchema>;
