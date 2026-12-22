import "server-only";
import { chunkMarkdown, parseFrontmatter, parseDocumentMeta } from "@/lib/rag/chunk";
import { embedTexts } from "@/lib/ai/embed";
import { replaceDocument } from "@/lib/db/document";
import { EMBEDDING_MODEL_ID } from "@/lib/ai/model";
import { updateBotFacts } from "@/lib/db/bot";

export async function ingestMarkdown(botId: string, markdown: string): Promise<string | null> {
  const { meta, body } = parseFrontmatter(markdown);
  if (meta.type === "facts") {
    await updateBotFacts(botId, body.trim());
    return null;
  }
  const chunks = chunkMarkdown(markdown);
  const strings = chunks.map((el) => el.header + "\n\n" + el.text);
  const vectors = await embedTexts(strings);
  const chunksInput = chunks.map((chunk, i) => ({
    chunkIndex: chunk.index,
    header: chunk.header,
    content: chunk.text,
    embedding: vectors[i],
    embeddingModel: EMBEDDING_MODEL_ID,
  }));
  const documentMeta = parseDocumentMeta(markdown);
  const result = await replaceDocument(botId, documentMeta, chunksInput);
  return result;
}
