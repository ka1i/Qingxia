export type TemplatePart = { type: "text"; text: string } | { type: "parameter"; name: string };

export function splitTemplateText(text: string): TemplatePart[] {
  const parts: TemplatePart[] = [];
  let offset = 0;
  for (const match of text.matchAll(/\[([^\[\]\r\n]+)\]/gu)) {
    if (match.index > offset) parts.push({ type: "text", text: text.slice(offset, match.index) });
    parts.push({ type: "parameter", name: match[1] });
    offset = match.index + match[0].length;
  }
  if (offset < text.length) parts.push({ type: "text", text: text.slice(offset) });
  return parts;
}
