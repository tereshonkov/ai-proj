import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Chat } from "@/components/widget/chat";

export function Widget({ botId, greeting }: { botId: string; greeting: string }) {
  return (
    <Card className="flex h-full w-full flex-col rounded-lg border border-border bg-background shadow-lg">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-center">AI-помощник</CardTitle>
        <CardDescription className="text-sm text-muted-foreground text-center">
          Поможем ответить на ваши вопросы
        </CardDescription>
      </CardHeader>
      <Separator />
      <Chat botId={botId} greeting={greeting} />
    </Card>
  );
}
