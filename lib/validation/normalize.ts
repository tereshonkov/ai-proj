// Удаляет служебные части AI SDK, оставляя только текстовые части сообщений.
export function normalizeChatBody(body: unknown): unknown {
  if (
    typeof body !== "object" ||
    body === null ||
    !("messages" in body) ||
    !Array.isArray(body.messages)
  ) {
    return body;
  }

  return {
    ...body,
    messages: body.messages.map((message) => {
      if (
        typeof message !== "object" ||
        message === null ||
        !("parts" in message) ||
        !Array.isArray(message.parts)
      ) {
        return message;
      }

      return {
        ...message,
        parts: message.parts.filter(
          (part: unknown) =>
            typeof part === "object" && part !== null && "type" in part && part.type === "text"
        ),
      };
    }),
  };
}
