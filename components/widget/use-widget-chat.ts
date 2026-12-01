import { useState, useRef, useEffect } from "react";
import { initialMessages } from "@/data/messages";
import { useChat } from "@ai-sdk/react";

export function useWidgetChat() {
  const { messages, sendMessage, status, error } = useChat({
    messages: initialMessages,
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
