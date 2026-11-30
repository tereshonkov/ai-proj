import { NextResponse } from "next/server";
import { generateAiResponse } from "@/lib/ai/generate";
import { chatSchema } from "@/lib/validation/chat";
import { createUIMessageStreamResponse, toUIMessageStream } from "ai";
import { normalizeChatBody } from "@/lib/validation/normalize";

/*
1. Закрою роут на всякий случай
2. Проверю Content-Type заголовок
3. Прочитаю тело запроса и сразу проверю на ошибку парсинга JSON что бы не кинуть в основной catch
4. Валидирую данные через нашу схему валидации без выброса ошибки
5. Если данные валидны, передаю сообщение нашей AI-функции
6. Возвращаю результат
7. Если что-то пошло не так, просто отправляю ошибку в консоль для отладки, не раскрывая детали пользователю
*/

export async function POST(req: Request) {
  try {
    // На всякий случай, вдруг я тупану где то что бы роут был закрыт в продакшине
    if (process.env.VERCEL_ENV === "production") {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    // Проверка Content-Type заголовка
    const contentType = req.headers.get("content-type");

    if (!contentType?.includes("application/json")) {
      return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
    }

    // Читаем тело запроса и сразу же обрабатываем возможную ошибку при парсинге JSON
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    // Функция нормализации рядом с валидацией
    const normalizedBody = normalizeChatBody(body);
    // Валидируем данные через нашу схему валидации без выброса ошибки
    const validation = chatSchema.safeParse(normalizedBody);

    if (!validation.success) {
      console.warn("[Chat API] Validation failed:", validation.error.issues);
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 });
    }

    // Получаем уже проверенные данные
    const { messages } = validation.data;
    // Проверка на наличия истории с ролью user
    const hasUserMessage = messages.some((el) => el.role === "user");
    if (!hasUserMessage) {
      console.warn("[Chat API] Request must contain at least one user message");

      return NextResponse.json({ error: "Invalid request data" }, { status: 400 });
    }

    // Передаём сообщение нашей AI-функции и обрабатываем возможные ошибки сервиса AI
    try {
      const result = await generateAiResponse(messages);
      // Возвращаем результат
      return createUIMessageStreamResponse({
        stream: toUIMessageStream({
          stream: result.stream,
          onError: (error) => {
            console.error("[AI Stream Error]:", error);
            return "Не удалось получить ответ. Попробуйте немного позже.";
          },
        }),
      });
    } catch (error) {
      console.error("AI provider error:", error);

      return NextResponse.json({ error: "AI service unavailable" }, { status: 503 });
    }
  } catch (error) {
    // Просто отправляем ошибку в консоль для отладки, не раскрывая детали пользователю
    console.error("Chat API error:", error);

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
