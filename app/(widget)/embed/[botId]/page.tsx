import { Widget } from "@/components/widget/widget";
import { z } from "zod";
import { notFound } from "next/navigation";
import { getBot } from "@/lib/db/bot";

export default async function Embed({ params }: { params: Promise<{ botId: string }> }) {
  const { botId } = await params;
  const parsed = z.uuid().safeParse(botId);
  if (!parsed.success) {
    notFound();
  }
  const bot = await getBot(botId);
  if (bot === null) {
    console.error("Greeting not found! test error!");
    notFound();
  }
  return (
    <div className="flex h-dvh items-center justify-center bg-background p-4">
      <Widget botId={botId} greeting={bot.greeting} />
    </div>
  );
}
