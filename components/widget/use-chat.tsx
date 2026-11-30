import { useState, useRef, useEffect } from "react";
import { initialMessages } from "@/data/messages";
import { useChat } from "@ai-sdk/react";

export function useChatHook() {
  // const [messages, setMessages] = useState(initialMessages);
  const { messages, sendMessage, status, error } = useChat({
    messages: initialMessages,
  });
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  function handleSubmit() {
    const content = input.trim();

    if (!content) return;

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
  };
}
