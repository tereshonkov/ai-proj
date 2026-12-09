import { type ErrorCode, ERROR_CODES } from "@/lib/errors/error-codes";
import { APICallError } from "ai";
import { z } from "zod";

const errorSchema = z.object({
  code: z.enum(ERROR_CODES),
  error: z.string().optional(),
});

export function getApiErrorCode(error: unknown): ErrorCode | null {
  if (!APICallError.isInstance(error)) return null;
  const body = error.responseBody;
  if (!body) return null;
  return parseErrorCode(body);
}

export function parseErrorCode(body: string): ErrorCode | null {
  try {
    const data: unknown = JSON.parse(body);
    const result = errorSchema.safeParse(data);
    if (result.success) {
      return result.data.code;
    }
  } catch (parseError) {
    console.warn("[Errors] Failed to parse API error response:", parseError);
  }
  return null;
}
