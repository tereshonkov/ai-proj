export type MessagePart = { type: "text" | "link"; value: string };
const LINK_PATTERN = /(https?:\/\/\S*[^\s.,!?;:)»"“”])/;

export function splitLinks(text: string): MessagePart[] {
  const arr = text.split(LINK_PATTERN).map<MessagePart>((el) => ({
    type: LINK_PATTERN.test(el) ? "link" : "text",
    value: el,
  }));
  return arr;
}
