"use client";

import { CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowUp } from "lucide-react";
import { useWidgetChat } from "@/components/widget/use-widget-chat";
import { MAX_MESSAGE_LENGTH } from "@/lib/constants";
import { MessageText } from "@/components/widget/message-text";

export function Chat({ botId, greeting }: { botId: string; greeting: string }) {
  const {
    messages,
    input,
    setInput,
    bottomRef,
    handleSubmit,
    handleKeyDown,
    error,
    status,
    isBusy,
    isHistoryLoading,
  } = useWidgetChat({ botId, greeting });
  return (
    <>
      <CardContent className="flex-1 min-h-0 p-0">
        <ScrollArea className="h-full w-full">
          <div className="flex flex-col gap-4 p-4" aria-busy={isHistoryLoading}>
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-3 text-sm whitespace-pre-wrap wrap-break-word ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {message.parts.map((part, index) => {
                    if (part.type === "text") {
                      return <MessageText key={index} text={part.text} />;
                    }

                    return null;
                  })}
                </div>
              </div>
            ))}
            {error && (
              <p className="text-sm text-destructive">
                Не удалось получить ответ. Попробуйте немного позже.
              </p>
            )}
            {status === "submitted" && (
              <p className="text-sm text-muted-foreground">Отправляем сообщение...</p>
            )}

            {status === "streaming" && (
              <p className="text-sm text-muted-foreground">AI печатает...</p>
            )}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>
      </CardContent>

      <CardFooter className="p-4">
        <div className="flex w-full items-center rounded-xl border border-input bg-background shadow-sm">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isHistoryLoading ? "Загрузка" : "Напишите сообщение..."}
            className="min-h-9 max-h-40 resize-none border-0 py-2 shadow-none focus-visible:ring-0"
            rows={1}
            aria-label="Сообщение..."
            maxLength={MAX_MESSAGE_LENGTH}
          />

          <Button
            size="icon"
            className="m-2 shrink-0 rounded-full cursor-pointer"
            onClick={handleSubmit}
            disabled={isBusy || !input.trim()}
            aria-label="Отправить сообщение"
          >
            <ArrowUp />
          </Button>
        </div>
      </CardFooter>
    </>
  );
}
