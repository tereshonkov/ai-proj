"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { initialMessages } from "@/data/messages";
import { ArrowUp } from "lucide-react";
import { useState, useRef, useEffect } from "react";

export function Widget() {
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

  return (
    <Card className="flex h-[500px] w-full flex-col rounded-lg border border-border bg-background shadow-lg">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-center">AI-помощник</CardTitle>
        <CardDescription className="text-sm text-muted-foreground text-center">
          Поможем ответить на ваши вопросы
        </CardDescription>
      </CardHeader>

      <Separator />

      <CardContent className="flex-1 min-h-0 p-0">
        <ScrollArea className="h-full w-full">
          <div className="flex flex-col gap-4 p-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-3 text-sm whitespace-pre-wrap break-words ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {message.content}
                  <div ref={bottomRef} />
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>

      <CardFooter className="p-4">
        <div className="flex w-full items-center rounded-xl border border-input bg-background shadow-sm">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Напишите сообщение..."
            className="min-h-9 max-h-40 resize-none border-0 py-2 shadow-none focus-visible:ring-0"
            rows={1}
          />

          <Button
            size="icon"
            className="m-2 shrink-0 rounded-full cursor-pointer"
            onClick={handleSubmit}
            disabled={!input.trim()}
          >
            <ArrowUp />
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
