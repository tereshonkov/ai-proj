import { z } from "zod";
import { readFileSync, readdirSync } from "node:fs";
import { ingestMarkdown } from "@/lib/rag/ingest";

const mainSchema = z.object({
  botId: z.uuid(),
  folder: z.string(),
});
async function main() {
  const [bot, path] = process.argv.slice(2);
  const validated = mainSchema.safeParse({ botId: bot, folder: path });

  if (!validated.success) {
    throw new Error("botId and folder are important! Usage: ingest-content.ts <botId> <folder>");
  }

  const { botId, folder } = validated.data;

  const names = readdirSync(folder, "utf-8");
  for (const name of names) {
    try {
      const text = readFileSync(`${folder}/${name}`, "utf-8");
      const res = await ingestMarkdown(botId, text);
      console.log({ res, name });
    } catch (err) {
      throw new Error(`Error in file ${name}`, { cause: err });
    }
  }
}

main();
