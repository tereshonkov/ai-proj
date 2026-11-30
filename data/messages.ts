import type { Message } from "@/types/chat";

export const initialMessages: Message[] = [
  {
    id: "1",
    role: "assistant",
    parts: [{ type: "text", text: "Здравствуйте! Чем могу помочь?" }],
  },
  {
    id: "2",
    role: "user",
    parts: [{ type: "text", text: "Хочу узнать стоимость изготовления шкафа." }],
  },
  {
    id: "3",
    role: "assistant",
    parts: [
      {
        type: "text",
        text: "Конечно! Подскажите, пожалуйста, примерные размеры шкафа, желаемый материал и тип конструкции.",
      },
    ],
  },
  {
    id: "4",
    role: "user",
    parts: [
      {
        type: "text",
        text: "Шкаф 2,4 на 2,6 метра.\nГлубина 60 см.",
      },
    ],
  },
];
