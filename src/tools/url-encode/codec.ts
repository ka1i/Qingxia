export type UrlMode = "component" | "url";

const maxTextCodeUnits = 1024 * 1024;
// A BMP character can expand to three UTF-8 bytes, each written as %XX.
// The decoder must accept every possible output of an accepted encoder input.
const maxEncodedCodeUnits = maxTextCodeUnits * 9;

export function encodeUrl(input: string, mode: UrlMode = "component"): string {
  if (input.length > maxTextCodeUnits) {
    throw new Error("原始文本过长，请缩短内容后重试。");
  }
  try {
    return mode === "url" ? encodeURI(input) : encodeURIComponent(input);
  } catch (cause) {
    if (cause instanceof URIError) throw new Error("输入包含不完整的 Unicode 字符，无法编码。");
    throw cause;
  }
}

export function decodeUrl(input: string, mode: UrlMode = "component"): string {
  if (input.length > maxEncodedCodeUnits) {
    throw new Error("编码文本过长，请缩短内容后重试。");
  }
  let output: string;
  try {
    // decodeURI deliberately preserves escaped URL delimiters; decode once only.
    output = mode === "url" ? decodeURI(input) : decodeURIComponent(input);
  } catch (cause) {
    if (cause instanceof URIError) throw new Error("无法解码，请检查百分号转义是否完整，以及内容是否为有效 UTF-8。");
    throw cause;
  }
  if (output.length > maxTextCodeUnits) {
    throw new Error("解码结果过长，请缩短输入后重试。");
  }
  return output;
}
