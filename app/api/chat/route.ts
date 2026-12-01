import { NextResponse } from "next/server";
import { generateAiResponse } from "@/lib/ai/generate";
import { chatSchema } from "@/lib/validation/chat";
import { normalizeChatBody } from "@/lib/validation/normalize";
import { createStreamResponseToClient } from "@/lib/ai/client-stream";

/**
 * Чат виджета: принимает историю диалога и отвечает потоком от модели.
 *
 * Порядок проверок важен: модель вызывается только на полностью проверенный вход.
 * - 404 — в production роут закрыт до появления лимитов (шаг 25).
 * - 415 — тело не JSON по Content-Type.
 * - 400 — невалидный JSON или история не прошла chatSchema
 *         (служебные части AI SDK перед этим убирает normalizeChatBody).
 * - 200 — поток. Ошибки модели (ключ, перегрузка, лимиты провайдера) приходят
 *         уже внутри потока через onError, статус поменять нельзя.
 * - 500 — ошибка нашего кода до начала потока. Детали только в лог.
 */

// Технический код ошибки потока. Посетитель его не видит: текст ошибки показывает клиент.
// Попадает в error.message у useChat и помогает отличить сбой потока от 400 и от ошибки сети.
const STREAM_ERROR_CODE = "stream_error";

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

    // Передаём сообщение нашей AI-функции
    const result = await generateAiResponse(messages);

    return createStreamResponseToClient(result.stream, STREAM_ERROR_CODE);
  } catch (error) {
    // Просто отправляем ошибку в консоль для отладки, не раскрывая детали пользователю
    console.error("Chat API error:", error);

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
