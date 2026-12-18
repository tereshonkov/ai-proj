import type { Chunk } from "@/lib/rag/chunk-type";
import { z } from "zod";

const metaSchema = z.object({
  title: z.string(),
  category: z.string().optional(),
  type: z.string(),
  description: z.string().optional(),
  url: z.string().optional(),
  slug: z.string().regex(/^[a-z0-9-]+$/, "slug: only lowercase latin letters, digits and '-'"),
});

export function parseDocumentMeta(markdown: string) {
  const { meta } = parseFrontmatter(markdown);
  const validated = metaSchema.safeParse(meta);
  if (!validated.success) {
    throw new Error(`Frontmatter: invalid fields ${z.prettifyError(validated.error)}`);
  }
  return validated.data;
}

export function parseFrontmatter(markdown: string): { meta: Record<string, string>; body: string } {
  // Преобразуем в массив наш документ
  const lines = markdown.split(/\r?\n/);
  // Если строка не начинается с --- то это битый файл
  if (lines[0] !== "---") {
    throw new Error("Frontmatter: file must start with `---` ", { cause: lines[0] });
  }

  // Что бы найти второе вхождение нам нужно отступить на 1 шаг вперед
  const remainingLines = lines.slice(1);
  // Тут мы нашли второе вхождение а занчит замыкающий ---
  const closingDelimiterIndex = remainingLines.indexOf("---");
  if (closingDelimiterIndex === -1) {
    throw new Error("Frontmatter: closing `---` not found");
  }
  // Находим где заканчивается наш formatter
  const end = 1 + closingDelimiterIndex;

  // Получаем массив форматера
  const frontmatterLines = lines.slice(1, end);

  //Во всех документах есть разделитель : будем по нему ориентироваться
  const meta: Record<string, string> = {};
  frontmatterLines.forEach((el) => {
    const keyEndIndex = el.indexOf(":");
    if (keyEndIndex === -1) {
      throw new Error(`Frontmatter: missing ":" in line "${el}"`);
    }
    const key = el.slice(0, keyEndIndex).trim();
    const value = el.slice(keyEndIndex + 1).trim();
    if (key.length === 0 || value.length === 0) {
      throw new Error(`Frontmatter: empty key or value in line "${el}"`);
    }
    meta[key] = value;
  });

  const bodyArr = lines.slice(end + 1);
  const body = bodyArr.join("\n");
  return {
    meta,
    body,
  };
}

export function chunkMarkdown(markdown: string): Chunk[] {
  const { body } = parseFrontmatter(markdown);
  const validatedMeta = parseDocumentMeta(markdown);
  const arr: Chunk[] = [];
  const bodyArr = body.split(/\r?\n/);
  let introEndIndex = bodyArr.findIndex((line) => line.startsWith("## "));
  if (introEndIndex === -1) {
    introEndIndex = bodyArr.length;
  }
  const introStart = bodyArr.findIndex((line) => line.startsWith("# "));
  if (introStart === -1) {
    throw new Error("Markdown: header `#` not found");
  }
  const introStartIndex = introStart + 1;
  const intro = bodyArr.slice(introStartIndex, introEndIndex).join("\n").trim();
  if (validatedMeta.title.length > 0 && intro.length > 0) {
    arr.push({
      title: validatedMeta.title,
      url: validatedMeta.url,
      category: validatedMeta.category,
      type: validatedMeta.type,
      header: validatedMeta.title,
      text: intro,
      index: arr.length,
    });
  }
  bodyArr.forEach((el, index) => {
    if (el.startsWith("## ")) {
      const header = el.slice(3).trim();
      const remainingLines = bodyArr.slice(index + 1);
      const endOfIndex = remainingLines.findIndex((line) => line.startsWith("## "));
      let body: string;
      if (endOfIndex !== -1) {
        body = remainingLines.slice(0, endOfIndex).join("\n").trim();
      } else {
        body = remainingLines.join("\n").trim();
      }
      if (header.length <= 0 || body.length <= 0) {
        return;
      }
      arr.push({
        title: validatedMeta.title,
        url: validatedMeta.url,
        category: validatedMeta.category,
        type: validatedMeta.type,
        header,
        text: body,
        index: arr.length,
      });
    }
  });
  return arr;
}
