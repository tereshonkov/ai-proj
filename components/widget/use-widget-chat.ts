import { useState, useRef, useEffect, useMemo } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, UIMessage } from "ai";
import type { WidgetMessageMetadata } from "@/types/chat";
import { readSession, saveSession, clearSession } from "@/lib/widget/session";
import { getApiErrorCode } from "@/lib/errors/get-error";
import { ERROR_CODES } from "@/lib/errors/error-codes";
import { fetchHistory } from "@/lib/widget/history";

export function useWidgetChat({ botId, greeting }: { botId: string; greeting: string }) {
  const initialMessages = useMemo(
    () =>
      [
        {
          id: "1",
          role: "assistant",
          parts: [{ type: "text", text: greeting }],
        },
      ] satisfies UIMessage<WidgetMessageMetadata>[],
    [greeting]
  );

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
  const { messages, sendMessage, status, error, setMessages, clearError } = useChat<
    UIMessage<WidgetMessageMetadata>
  >({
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
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);
  const isBusy = status === "submitted" || status === "streaming" || isHistoryLoading;

  useEffect(() => {
    if (!error) return;

    const code = getApiErrorCode(error);

    if (code === ERROR_CODES.INVALID_SESSION) {
      clearSession(botId);
      setMessages(initialMessages);
      clearError();
    }
  }, [error, botId, setMessages, clearError, initialMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  useEffect(() => {
    let ignore = false;
    async function loadHistory() {
      try {
        const session = readSession(botId);
        if (!session) return;

        const history = await fetchHistory(botId, session);

        if (ignore) return;

        if (history.status === "OK") {
          setMessages([...initialMessages, ...history.messages]);
        } else if (history.status === "INVALID_SESSION") {
          clearSession(botId);
        }
      } finally {
        if (!ignore) {
          setIsHistoryLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      ignore = true;
    };
  }, [botId, initialMessages, setMessages]);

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
    isHistoryLoading,
  };
}
