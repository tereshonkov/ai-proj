import type { Chunk } from "@/lib/rag/chunk-type";

function parseFrontmatter(markdown: string): { meta: Record<string, string>; body: string } {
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
  const { meta, body } = parseFrontmatter(markdown);
  const arr: Chunk[] = [];
  const bodyArr = body.split(/\r?\n/);
  const interviewEndIndex = bodyArr.findIndex((line) => line.startsWith("## "));
  if (interviewEndIndex === -1) {
    throw new Error("Frontmatter: header `##` not found");
  }
  const interviewStart = bodyArr.findIndex((line) => line.startsWith("# "));
  if (interviewStart === -1) {
    throw new Error("Frontmatter: header `#` not found");
  }
  const interviewStartIndex = interviewStart + 1;
  const interview = bodyArr.slice(interviewStartIndex, interviewEndIndex).join("\n").trim();
  if (meta.title.length > 0 && interview.length > 0) {
    arr.push({
      title: meta.title,
      url: meta.url,
      category: meta.category,
      type: meta.type,
      header: meta.title,
      text: interview,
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
        title: meta.title,
        url: meta.url,
        category: meta.category,
        type: meta.type,
        header,
        text: body,
        index: arr.length,
      });
    }
  });
  return arr;
}
