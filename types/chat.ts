import type { UIMessage } from "ai";

export type Message = UIMessage;

export type ChatMetadata = {
  visitorToken: string;
  conversationId: string;
};
