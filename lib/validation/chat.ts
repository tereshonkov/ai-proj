import { z } from "zod";
import { MAX_MESSAGE_LENGTH } from "@/lib/constants";

// Защита от злоупотребления: нормальный диалог до этого не доходит.
// Не путать с aiConfig.maxMessages: это обрезка истории для модели.
const MAX_HISTORY_MESSAGES = 100;

const partsSchema = z.object({
  type: z.literal("text"),
  text: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
});

const messageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["user", "assistant"]),
  parts: z.array(partsSchema).min(1),
});

const messagesSchema = z.array(messageSchema).refine((mess) => mess.at(-1)?.role === "user", {
  message: "The last message must be from the user",
});

export const chatSchema = z.object({
  messages: messagesSchema.max(MAX_HISTORY_MESSAGES).min(1),
});

export type ChatInput = z.infer<typeof chatSchema>;

export type Messages = z.infer<typeof messagesSchema>;
