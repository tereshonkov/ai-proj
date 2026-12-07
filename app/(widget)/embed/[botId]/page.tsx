import { Widget } from "@/components/widget/widget";

export default async function Embed({ params }: { params: Promise<{ botId: string }> }) {
  const { botId } = await params;
  return (
    <div className="flex h-dvh items-center justify-center bg-background p-4">
      <Widget botId={botId} />
    </div>
  );
}
