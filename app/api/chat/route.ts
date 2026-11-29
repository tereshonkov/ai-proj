import { NextResponse } from "next/server";
import { getAIResponse } from "@/lib/ai/ai";
import { chatSchema } from "@/lib/validation/chat";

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

    // Валидируем данные через нашу схему валидации без выброса ошибки
    const validation = chatSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 });
    }

    // Получаем уже проверенные данные
    const { textInput } = validation.data;

    // Передаём сообщение нашей AI-функции и обрабатываем возможные ошибки сервиса AI
    let result: Awaited<ReturnType<typeof getAIResponse>>;

    try {
      result = await getAIResponse(textInput);
    } catch (error) {
      console.error("AI provider error:", error);

      return NextResponse.json({ error: "AI service unavailable" }, { status: 503 });
    }

    // Возвращаем результат
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // Просто отправляем ошибку в консоль для отладки, не раскрывая детали пользователю
    console.error("Chat API error:", error);

    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
