import type { UIMessage } from "ai";

export type Message = UIMessage;

export type ChatMetadata = {
  visitorToken: string;
  conversationId: string;
};

export type WidgetMessageMetadata = {
  conversationId: string;
  visitorToken: string;
};
