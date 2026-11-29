import type { Message } from "@/types/chat";

export const initialMessages: Message[] = [
  {
    id: "1",
    role: "assistant",
    content: "Здравствуйте! Чем могу помочь?",
  },
  {
    id: "2",
    role: "user",
    content: "Хочу узнать стоимость изготовления шкафа.",
  },
  {
    id: "3",
    role: "assistant",
    content:
      "Конечно! Подскажите, пожалуйста, примерные размеры шкафа, желаемый материал и тип конструкции.",
  },
  {
    id: "4",
    role: "user",
    content: "Шкаф 2,4 на 2,6 метра.\nГлубина 60 см.",
  },
];
