import { NextResponse, after } from "next/server";
import { generateAiResponse } from "@/lib/ai/generate";
import { chatSchema } from "@/lib/validation/chat";
import { createStreamResponseToClient } from "@/lib/ai/client-stream";
import { getBot } from "@/lib/db/bot";
import { verifyVisitorToken, createConversation } from "@/lib/db/conversation";
import { getConversationMessages, saveMessage } from "@/lib/db/message";
import type { ModelMessage } from "ai";
import { ERROR_CODES } from "@/lib/errors/error-codes";
import { saveModelCall } from "@/lib/db/model-call";
import type { ModelCallStats } from "@/lib/ai/model-call-type";
import { embedTexts } from "@/lib/ai/embed";
import { searchChunks } from "@/lib/db/search";
import { buildSystemPrompt } from "@/lib/ai/prompt";
import { rewriteQuestion } from "@/lib/ai/rewrite-question";
import { toSafeModelError } from "@/lib/ai/error";
import { MATCH_COUNT, MIN_SIMILARITY } from "@/lib/rag/config";

/**
 * POST /api/chat
 *
 * API чата виджета. Валидирует запрос, проверяет доступ к беседе,
 * загружает историю, сохраняет сообщение пользователя и возвращает
 * потоковый ответ AI.
 *
 * Порядок обработки:
 * 1. Проверка доступности роута (production пока закрыт).
 * 2. Проверка Content-Type и парсинг JSON.
 * 3. Валидация входных данных через chatSchema.
 * 4. Получение бота и проверка его существования.
 * 5. Проверка visitor token для существующей беседы
 *    или создание новой беседы.
 * 6. Загрузка истории сообщений.
 * 7. Сохранение нового сообщения пользователя.
 * 8. Генерация ответа AI и сохранение ответа ассистента через onFinish.
 * 9. Преобразование потока в UI Message Stream и отправка клиенту.
 *
 * HTTP-ответы:
 * - 400 — отсутствует visitor token или некорректные входные данные.
 * - 404 — роут закрыт, бот или беседа не найдены либо токен недействителен.
 * - 415 — неподдерживаемый Content-Type.
 * - 500 — внутренняя ошибка до начала отправки потока.
 * - 200 — потоковый ответ. Ошибки генерации и обработки потока
 *         передаются через stream; изменить HTTP-статус после его начала нельзя.
 *
 * STREAM_ERROR_CODE используется как технический код ошибки потока.
 * Он не предназначен для непосредственного отображения пользователю.
 *
 * Ошибки сохраняются в серверных логах. Детали внутренней реализации
 * и инфраструктуры клиенту не раскрываются.
 *
 * Примечание: успешная отправка ответа клиенту не гарантирует,
 * что сообщение ассистента успешно сохранено в БД.
 *
 */

export async function POST(req: Request) {
  try {
    // На всякий случай, вдруг я тупану где то что бы роут был закрыт в продакшине
    if (process.env.VERCEL_ENV === "production") {
      return NextResponse.json(
        { code: ERROR_CODES.NOT_FOUND, error: "Not found" },
        { status: 404 }
      );
    }
    // Проверка Content-Type заголовка
    const contentType = req.headers.get("content-type");

    if (!contentType?.includes("application/json")) {
      return NextResponse.json(
        {
          code: ERROR_CODES.UNSUPPORTED_MEDIA_TYPE,
          error: "Content-Type must be application/json",
        },
        { status: 415 }
      );
    }
    // Читаем тело запроса и сразу же обрабатываем возможную ошибку при парсинге JSON
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { code: ERROR_CODES.INVALID_JSON, error: "Invalid JSON" },
        { status: 400 }
      );
    }
    // Валидируем данные через нашу схему валидации без выброса ошибки
    const validation = chatSchema.safeParse(body);

    if (!validation.success) {
      console.warn("[Chat API] Validation failed:", validation.error.issues);
      return NextResponse.json(
        { code: ERROR_CODES.VALIDATION_ERROR, error: "Invalid request data" },
        { status: 400 }
      );
    }

    // Получаем уже проверенные данные
    const { botId, conversationId, message } = validation.data;

    const bot = await getBot(botId);
    if (!bot) {
      return NextResponse.json(
        { code: ERROR_CODES.BOT_NOT_FOUND, error: "Bot not found" },
        { status: 404 }
      );
    }

    // Получаем токен
    const token = req.headers.get("x-visitor-token");
    let activeConversationId: string;
    let newVisitorToken: string | undefined;

    // Если conversationId передан, проверяем токен и существование беседы
    if (conversationId) {
      if (!token) {
        return NextResponse.json(
          { code: ERROR_CODES.INVALID_SESSION, error: "Missing visitor token" },
          { status: 400 }
        );
      }

      const isValidToken = await verifyVisitorToken(botId, conversationId, token);

      if (!isValidToken) {
        return NextResponse.json(
          { code: ERROR_CODES.INVALID_SESSION, error: "Not found" },
          { status: 404 }
        );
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

    const handleModelCall = async (stats: ModelCallStats) => {
      await saveModelCall({
        bot_id: botId,
        conversation_id: activeConversationId,
        model: stats.model,
        finish_reason: stats.finishReason,
        input_tokens: stats.inputTokens,
        output_tokens: stats.outputTokens,
        cost_usd: stats.costUsd,
        ttft_ms: stats.ttftMs,
        duration_ms: stats.durationMs,
        answer_saved: stats.answerSaved,
        purpose: stats.purpose,
      });
    };
    let searchQuery = message;
    if (messages.length > 1) {
      try {
        searchQuery = await rewriteQuestion(messages, handleModelCall);
      } catch (error) {
        console.error("[AI] Failed to rewrite question, using original:", toSafeModelError(error));
      }
    }
    const [questionVector] = await embedTexts([searchQuery]);
    const chunks = await searchChunks(botId, questionVector, MATCH_COUNT);
    for (const chunk of chunks) {
      console.log(
        `[RAG]: \n Header: ${chunk.header} \n, Title: ${chunk.title} \n,  Similariti: ${chunk.similarity}`
      );
    }
    const filteredChunks = chunks.filter((el) => el.similarity > MIN_SIMILARITY);
    const prompt = buildSystemPrompt({
      instructions: bot.instructions,
      facts: bot.facts,
      chunks: filteredChunks,
    });

    // Передаём сообщение и инструкции нашей AI-функции
    const result = generateAiResponse(messages, prompt, handleFinish, handleModelCall);

    // after() регистрирует фоновую работу у платформы: без него Vercel может заморозить функцию после закрытия ответа. Локально и без нагрузки работает и так, но это не гарантировано
    after(async () => {
      await result.consumeStream();
    });

    // Возвращаем поток ответа клиенту, включая новый токен и ID беседы, если они были созданы
    return createStreamResponseToClient(
      result.stream,
      ERROR_CODES.STREAM_ERROR,
      newVisitorToken
        ? { visitorToken: newVisitorToken, conversationId: activeConversationId }
        : undefined
    );
  } catch (error) {
    // Просто отправляем ошибку в консоль для отладки, не раскрывая детали пользователю
    console.error("Chat API error:", error);

    return NextResponse.json(
      { code: ERROR_CODES.INTERNAL_ERROR, error: "Internal server error" },
      { status: 500 }
    );
  }
}
