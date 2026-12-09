import "server-only";
import { randomBytes } from "node:crypto";
import { createHash } from "node:crypto";

export function generateVisitorToken(): string {
  return randomBytes(32).toString("base64url");
}
export function hashVisitorToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
