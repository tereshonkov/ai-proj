import { NextResponse } from "next/server";
import { generateAiResponse } from "@/lib/ai/generate";
import { chatSchema } from "@/lib/validation/chat";
import { createStreamResponseToClient } from "@/lib/ai/client-stream";
import { getBot } from "@/lib/db/bot";
import { verifyVisitorToken, createConversation } from "@/lib/db/conversation";
import { getConversationMessages, saveMessage } from "@/lib/db/message";
import type { ModelMessage } from "ai";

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
 * Вопросы к ментору:
 * 1. Нужно предложить создание таблицы turn для логирования всего процесса от начала диалога, есть момент по поводу try/catch в generateAiResponse, что если ошибка произойдет в onFinish, то она не будет поймана в POST. Нужно ли это исправлять?
 * 2. По поводу функций whaitUntil и встроеного after() от Next.js который они и рекомендуют, может и стоит использовать after() для логирования и аналитики но не уверен что это даст какие то гарантии сохранения в БД точнее гарантий таких не кто не даст. А если таких гарантий нет то какие наши действия? Если на этапе MVP я возможно бы это логировал а если есть какие то моменты с сохранением вообще не сохранял именно этот диалог и отправлял бы себе ошибку, а пользователь начнет новый чат но это все нужно обговорить, ну или новая генерация как вариант.
 * 3. Стоит ли рассмотреть вариант с очередями как это могло бы помочь в случае если поток прервется и не успеет сохранить сообщение ассистента, но это уже более сложная архитектура и нужно понять стоит ли усложнять.
 */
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

    result.consumeStream().then(undefined, (error) => {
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
