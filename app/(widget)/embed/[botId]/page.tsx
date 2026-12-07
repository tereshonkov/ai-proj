import { Widget } from "@/components/widget/widget";
import { z } from "zod";
import { notFound } from "next/navigation";

export default async function Embed({ params }: { params: Promise<{ botId: string }> }) {
  const { botId } = await params;
  const schema = z.uuid().safeParse(botId);
  if (!schema.success) {
    notFound();
  }
  return (
    <div className="flex h-dvh items-center justify-center bg-background p-4">
      <Widget botId={botId} />
    </div>
  );
}
