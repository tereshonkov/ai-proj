import type { WidgetMessageMetadata } from "@/types/chat";

function sessionKey(botId: string): string {
  return `attia:chat:${botId}`;
}

export function readSession(botId: string): WidgetMessageMetadata | null {
  const data = localStorage.getItem(sessionKey(botId));

  if (data === null) return null;

  try {
    const parsed = JSON.parse(data);
    if (typeof parsed.conversationId !== "string" || typeof parsed.visitorToken !== "string")
      return null;
    return {
      conversationId: parsed.conversationId,
      visitorToken: parsed.visitorToken,
    };
  } catch {
    return null;
  }
} // null, если нет или битая

export function saveSession(botId: string, session: WidgetMessageMetadata): void {
  try {
    if (session?.conversationId && session?.visitorToken) {
      localStorage.setItem(
        sessionKey(botId),
        JSON.stringify({
          conversationId: session.conversationId,
          visitorToken: session.visitorToken,
        })
      );
    }
  } catch (err) {
    console.error(err);
  }
}

export function clearSession(botId: string): void {
  localStorage.removeItem(sessionKey(botId));
} // понадобится в 2в
