import { type ErrorCode, ERROR_CODES } from "@/lib/errors/error-codes";
import { APICallError } from "ai";
import { z } from "zod";

export const errorSchema = z.object({
  code: z.enum(ERROR_CODES),
  error: z.string(),
});

export function getApiErrorCode(error: unknown): ErrorCode | null {
  if (!APICallError.isInstance(error)) return null;
  const body = error.responseBody;
  if (!body) return null;
  try {
    const data: unknown = JSON.parse(body);
    const result = errorSchema.safeParse(data);
    if (result.success) {
      return result.data.code;
    }
  } catch (parseError) {
    console.error("[Chat] Failed to parse API error response:", parseError);
  }
  return null;
}
