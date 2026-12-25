import { splitLinks } from "@/lib/widget/links";

export function MessageText({ text }: { text: string }) {
  return (
    <span>
      {splitLinks(text).map((part, index) => {
        if (part.type === "link") {
          return (
            <a
              key={index}
              href={part.value}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {part.value}
            </a>
          );
        }
        return <span key={index}>{part.value}</span>;
      })}
    </span>
  );
}
