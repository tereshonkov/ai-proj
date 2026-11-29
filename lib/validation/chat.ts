import { z } from "zod";

export const chatSchema = z.object({
  textInput: z.string().trim().min(1).max(2000),
});
