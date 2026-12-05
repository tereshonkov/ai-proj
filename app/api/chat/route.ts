import { NextResponse } from "next/server";
import { generateAiResponse } from "@/lib/ai/generate";
import { chatSchema } from "@/lib/validation/chat";
import { createStreamResponseToClient } from "@/lib/ai/client-stream";
import { getBot } from "@/lib/db/bot";
import { verifyVisitorToken, createConversation } from "@/lib/db/conversation";
import { getConversationMessages, saveMessage } from "@/lib/db/message";
import type { ModelMessage } from "ai";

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
    // Валидируем данные через нашу схему валидации без выброса ошибки
    const validation = chatSchema.safeParse(body);

    if (!validation.success) {
      console.warn("[Chat API] Validation failed:", validation.error.issues);
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 });
    }

    // Получаем уже проверенные данные
    const { botId, conversationId, message } = validation.data;

    const bot = await getBot(botId);
    if (!bot) {
      return NextResponse.json({ error: "Bot not found" }, { status: 404 });
    }

    // Получаем токен
    const token = req.headers.get("x-visitor-token");
    let activeConversationId: string;
    let newVisitorToken: string | undefined;

    // Если conversationId передан, проверяем токен и существование беседы
    if (conversationId) {
      if (!token) {
        return NextResponse.json({ error: "Missing visitor token" }, { status: 400 });
      }

      const isValidToken = await verifyVisitorToken(botId, conversationId, token);

      if (!isValidToken) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }

      activeConversationId = conversationId;
    } else {
      const { conversationId: createdConversationId, visitorToken } =
        await createConversation(botId);

      activeConversationId = createdConversationId;
      newVisitorToken = visitorToken;
    }

    // Получаем историю сообщений для текущей беседы
    const historyMessages = await getConversationMessages(botId, activeConversationId);
    if (historyMessages === null) {
      throw new Error(`Conversation ${activeConversationId} not found for bot ${botId}`);
    }

    // Сохраняем сообщение пользователя в базу данных
    await saveMessage(botId, activeConversationId, "user", message);

    // Формируем массив сообщений для модели, включая историю и текущее сообщение
    const messages: ModelMessage[] = [
      ...historyMessages.map((el) => ({ role: el.role, content: el.content })),
      { role: "user", content: message },
    ];

    const handleFinish = async (text: string) => {
      await saveMessage(botId, activeConversationId, "assistant", text);
    };

    // Передаём сообщение и инструкции нашей AI-функции
    const result = generateAiResponse(messages, bot.instructions, handleFinish);

    result.consumeStream().then((error) => {
      console.error("[Chat API] Stream consumption error:", error);
    });

    // Возвращаем поток ответа клиенту, включая новый токен и ID беседы, если они были созданы
    return createStreamResponseToClient(
      result.stream,
      STREAM_ERROR_CODE,
      newVisitorToken
        ? { visitorToken: newVisitorToken, conversationId: activeConversationId }
        : undefined
    );
  } catch (error) {
    // Просто отправляем ошибку в консоль для отладки, не раскрывая детали пользователю
    console.error("Chat API error:", error);

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
