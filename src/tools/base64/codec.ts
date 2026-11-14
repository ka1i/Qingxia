export type Base64Alphabet = "base64" | "base64url";

export function encodeBase64(
  bytes: Uint8Array,
  { alphabet = "base64", omitPadding = false }: { alphabet?: Base64Alphabet; omitPadding?: boolean } = {},
): string {
  const chunkSize = 32 * 1024;
  let binary = "";
  // Keep large inputs below the engine's function argument limit.
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  let encoded = btoa(binary);
  if (alphabet === "base64url") encoded = encoded.replace(/\+/g, "-").replace(/\//g, "_");
  return omitPadding ? encoded.replace(/=+$/, "") : encoded;
}

/** Accepts ASCII whitespace and complete unpadded bytes; rejects nonzero padding bits. */
export function decodeBase64(encoded: string, alphabet: Base64Alphabet = "base64"): Uint8Array<ArrayBuffer> {
  const normalized = encoded.replace(/[\x09-\x0d\x20]/g, "");
  const validCharacters = alphabet === "base64url" ? /^[A-Za-z0-9_-]*={0,2}$/ : /^[A-Za-z0-9+/]*={0,2}$/;
  const unpadded = normalized.replace(/=+$/, "");
  const padding = normalized.length - unpadded.length;
  // Avoid a repeated four-character regex group: large valid inputs can exhaust its stack.
  if (!validCharacters.test(normalized) || unpadded.length % 4 === 1 || (padding > 0 && normalized.length % 4 !== 0)) {
    throw new Error("请输入有效的 Base64 编码，并检查所选格式。");
  }
  const standard = normalized.replace(/-/g, "+").replace(/_/g, "/");
  const remainder = unpadded.length % 4;
  const paddingMask = remainder === 2 ? 15 : remainder === 3 ? 3 : 0;
  const lastSextet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".indexOf(standard[unpadded.length - 1]);
  if ((lastSextet & paddingMask) !== 0) {
    throw new Error("请输入有效的 Base64 编码：补位位必须为零。");
  }
  const binary = atob(standard);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

// Data URL metadata uses URL-safe MIME tokens and unquoted parameters.
const mimeToken = "[A-Za-z0-9!#$&^_.+%-]+";
const mediaTypePattern = new RegExp(`^${mimeToken}/${mimeToken}(?:;${mimeToken}=${mimeToken})*$`);

function validateMediaType(mediaType: string) {
  if (!mediaTypePattern.test(mediaType)) throw new Error("Data URL 的媒体类型无效。");
}

export function createDataUrl(bytes: Uint8Array, mediaType = "application/octet-stream"): string {
  validateMediaType(mediaType);
  return `data:${mediaType};base64,${encodeBase64(bytes)}`;
}

/** Only Base64 Data URLs are supported; percent-encoded non-Base64 bodies are rejected. */
export function parseDataUrl(url: string): { mediaType: string; bytes: Uint8Array<ArrayBuffer> } {
  const comma = url.indexOf(",");
  if (!/^data:/i.test(url) || comma < 0 || !/;base64$/i.test(url.slice(0, comma))) {
    throw new Error("请输入带有 ;base64 的有效 Data URL。");
  }
  const metadata = url.slice(5, comma - 7);
  const mediaType = metadata === "" ? "text/plain;charset=US-ASCII" : metadata.startsWith(";") ? `text/plain${metadata}` : metadata;
  validateMediaType(mediaType);
  let payload: string;
  try {
    payload = decodeURIComponent(url.slice(comma + 1));
  } catch {
    throw new Error("Data URL 包含无效的百分号编码。");
  }
  return { mediaType, bytes: decodeBase64(payload) };
}

export type StringEncodingOptions =
  | { format: "data-url" }
  | { format?: Base64Alphabet; omitPadding?: boolean };

const maxStringBytes = 10 * 1024 * 1024;
const maxEncodedCharacters = 16 * 1024 * 1024;

export function encodeString(text: string, options: StringEncodingOptions = {}): string {
  if (text.length > maxStringBytes) throw new Error("字符串超过 10 MiB，请缩短输入内容。");
  // In Unicode mode valid surrogate pairs are single code points outside this range.
  if (/[\uD800-\uDFFF]/u.test(text)) throw new Error("输入包含不完整的 Unicode 字符，请修正后重试。");
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > maxStringBytes) throw new Error("字符串超过 10 MiB，请缩短输入内容。");
  return options.format === "data-url"
    ? createDataUrl(bytes, "text/plain;charset=utf-8")
    : encodeBase64(bytes, { alphabet: options.format, omitPadding: options.omitPadding });
}

/** Data URLs always use the standard alphabet; text must be UTF-8 or declared ASCII. */
export function decodeString(encoded: string, alphabet: Base64Alphabet = "base64"): string {
  if (encoded.length > maxEncodedCharacters) throw new Error("编码输入过长，最多支持 16 Mi 个字符。");
  const { bytes, mediaType } = /^data:/i.test(encoded.trim())
    ? parseDataUrl(encoded.trim())
    : { bytes: decodeBase64(encoded, alphabet), mediaType: "" };
  if (bytes.length > maxStringBytes) throw new Error("解码结果超过 10 MiB，请使用更短的字符串。");
  for (const [, declaration] of mediaType.matchAll(/;charset=([^;]+)/gi)) {
    let charset: string;
    try {
      charset = decodeURIComponent(declaration).toLowerCase();
    } catch {
      throw new Error("Data URL 字符集包含无效的百分号编码。");
    }
    if (charset !== "utf-8" && charset !== "utf8" && charset !== "us-ascii") {
      throw new Error("不支持此 Data URL 字符集，请提供 UTF-8 字符串。");
    }
    if (charset === "us-ascii" && bytes.some((byte) => byte > 0x7f)) {
      throw new Error("Data URL 声明为 US-ASCII，但包含非 ASCII 字节。");
    }
  }
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error("解码结果不是有效的 UTF-8 字符串，请检查输入内容。");
  }
}
