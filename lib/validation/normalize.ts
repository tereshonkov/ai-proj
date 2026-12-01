/**
 * Убирает из сообщений служебные части AI SDK (step-start и т.п.), оставляя только части type: "text".
 *
 * Ничего не валидирует и не чинит: если body или сообщение имеют неожиданную форму,
 * возвращает их без изменений. Решение принимает chatSchema и отвечает 400.
 * Проверки типов внутри нужны, чтобы на мусорных данных не упасть с TypeError (500).
 *
 * Вызывать до chatSchema.safeParse: иначе схема отклонит обычные сообщения клиента.
 */
export function normalizeChatBody(body: unknown): unknown {
  // Копируем все свойства body; messages перезаписываем ниже.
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
        // Копируем все свойства message, и фильтруем parts оставляя только текстовые части
        ...message,
        parts: message.parts.filter(
          (part: unknown) =>
            typeof part === "object" && part !== null && "type" in part && part.type === "text"
        ),
      };
    }),
  };
}
