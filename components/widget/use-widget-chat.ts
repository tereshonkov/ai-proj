import { useState, useRef, useEffect, useMemo } from "react";
import { initialMessages } from "@/data/messages";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, UIMessage } from "ai";
import type { WidgetMessageMetadata } from "@/types/chat";
import { readSession, saveSession } from "@/lib/widget/session";

export function useWidgetChat({ botId }: { botId: string }) {
  const transport = useMemo(() => {
    return new DefaultChatTransport({
      api: "/api/chat",
      prepareSendMessagesRequest: ({ messages }) => {
        const lastMessage = messages.at(-1);
        let messageText;
        if (lastMessage?.role === "user") {
          messageText = lastMessage.parts
            .filter((el) => el.type === "text")
            .map((el) => el.text)
            .join("");
        }
        if (!messageText) {
          throw new Error("Last message must be a non-empty user message");
        }
        const session = readSession(botId);
        const headers: Record<string, string> = {};
        if (session) {
          headers["x-visitor-token"] = session.visitorToken;
        }
        return {
          headers,
          body: {
            botId,
            conversationId: session?.conversationId,
            message: messageText,
          },
        };
      },
    });
  }, [botId]);
  const { messages, sendMessage, status, error } = useChat<UIMessage<WidgetMessageMetadata>>({
    messages: initialMessages,
    transport,
    onFinish: ({ message }) => {
      const metadata = message.metadata;
      if (metadata) {
        saveSession(botId, metadata);
      }
    },
  });
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const isBusy = status === "submitted" || status === "streaming";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  function handleSubmit() {
    const content = input.trim();

    if (!content) return;

    if (isBusy) return;

    sendMessage({ text: content });

    setInput("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }
  return {
    messages,
    input,
    setInput,
    bottomRef,
    handleSubmit,
    handleKeyDown,
    status,
    error,
    isBusy,
  };
}
