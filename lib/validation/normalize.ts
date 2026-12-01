// Удаляет служебные части AI SDK, оставляя только текстовые части сообщений.
export function normalizeChatBody(body: unknown): unknown {
  // Проверяем что если body не является объектом или не имеет свойства messages, возвращаем его как есть
  if (
    typeof body !== "object" ||
    body === null ||
    !("messages" in body) ||
    !Array.isArray(body.messages)
  ) {
    return body;
  }

  return {
    // Копируем все свойства body, та же проверка на случай если body не является объектом или не имеет свойства messages, возвращаем его как есть перезаписывая messages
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
        // Копируем все свойства message, кроме parts, и фильтруем parts оставляя только текстовые части
        ...message,
        parts: message.parts.filter(
          (part: unknown) =>
            typeof part === "object" && part !== null && "type" in part && part.type === "text"
        ),
      };
    }),
  };
}
