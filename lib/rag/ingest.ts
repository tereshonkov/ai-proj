import "server-only";
import { chunkMarkdown, parseFrontmatter, parseDocumentMeta } from "@/lib/rag/chunk";
import { embedTexts } from "@/lib/ai/embed";
import { replaceDocument } from "@/lib/db/document";
import { EMBEDDING_MODEL_ID } from "@/lib/ai/model";

export async function ingestMarkdown(botId: string, markdown: string): Promise<string | null> {
  const type = parseFrontmatter(markdown).meta.type;
  if (type === "facts") {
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
  const meta = parseDocumentMeta(markdown);
  const result = await replaceDocument(botId, meta, chunksInput);
  return result;
}
