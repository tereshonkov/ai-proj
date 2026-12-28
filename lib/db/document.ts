import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { toSafeDbError } from "@/lib/db/error";

export type DocumentInput = {
  title: string;
  url?: string;
  category?: string;
  type: string;
  description?: string;
  slug: string;
};
export type ChunkInput = {
  chunkIndex: number;
  header: string;
  content: string;
  embedding: number[];
  embeddingModel: string;
};

export async function replaceDocument(
  botId: string,
  document: DocumentInput,
  chunks: ChunkInput[]
): Promise<string> {
  const { data, error } = await supabaseAdmin.rpc("replace_document", {
    p_bot_id: botId,
    p_slug: document.slug,
    p_title: document.title,
    p_type: document.type,
    p_url: document.url,
    p_category: document.category,
    p_description: document.description,
    p_chunks: chunks.map((c) => ({
      chunk_index: c.chunkIndex,
      header: c.header,
      content: c.content,
      embedding: c.embedding,
      embedding_model: c.embeddingModel,
    })),
  });

  if (error) {
    throw new Error(`Failed to replace document for bot ${botId}, slug ${document.slug}`, {
      cause: toSafeDbError(error),
    });
  }
  return data;
}
