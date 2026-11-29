import { useState, useRef, useEffect } from "react";
import { initialMessages } from "@/data/messages";

export function useChatHook() {
  const [messages, setMessages] = useState(initialMessages);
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

    const newMessage = {
      id: crypto.randomUUID(),
      role: "user" as const,
      content,
    };

    setMessages((prevMessages) => [...prevMessages, newMessage]);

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
  };
}
