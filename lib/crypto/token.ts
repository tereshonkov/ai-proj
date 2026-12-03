import "server-only";
import { randomBytes } from "node:crypto";
import { createHash } from "node:crypto";

export function generateVisitorToken(): string {
  const bytes = randomBytes(32).toString("base64url");
  return bytes;
}
export function hashVisitorToken(token: string): string {
  const hash = createHash("sha256").update(token).digest("hex");
  return hash;
}
