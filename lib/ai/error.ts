import { APICallError } from "ai";

export function toSafeModelError(error: unknown) {
  if (APICallError.isInstance(error)) {
    return {
      statusCode: error.statusCode,
      responseBody: error.responseBody,
    };
  } else if (error instanceof Error) {
    return error.message;
  } else {
    return String(error);
  }
}
