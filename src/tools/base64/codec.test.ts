import { expect, test } from "vitest";
import { decodeBase64, encodeBase64, parseDataUrl, createDataUrl, encodeString, decodeString } from "./codec";

const bytes = (text: string) => new TextEncoder().encode(text);
const text = (encoded: string) => new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(decodeBase64(encoded));

test("encodes standard Base64 with the required padding", () => {
  for (const [text, expected] of [
    ["", ""],
    ["f", "Zg=="],
    ["fo", "Zm8="],
    ["foo", "Zm9v"],
    ["foobar", "Zm9vYmFy"],
    ["你好", "5L2g5aW9"],
    ["😀", "8J+YgA=="],
  ]) {
    expect(encodeBase64(bytes(text))).toBe(expected);
  }
});

test("decodes padded and unpadded UTF-8 text", () => {
  for (const [encoded, expected] of [
    ["", ""],
    ["Zg==", "f"],
    ["Zg", "f"],
    ["Zm8", "fo"],
    ["Zm9v", "foo"],
    ["5L2g5aW9", "你好"],
    ["8J+YgA", "😀"],
  ]) {
    expect(text(encoded)).toBe(expected);
  }
});

test("ignores ASCII whitespace when decoding pasted Base64", () => {
  expect(text(" \t5L2g\r\n5aW9\v\f")).toBe("你好");
  expect(text(" \n\t")).toBe("");
});

test("preserves newlines, null bytes and a leading Unicode BOM", () => {
  const original = "\uFEFF你好\n😀\r\n\0";
  expect(text(encodeBase64(bytes(original)))).toBe(original);
  expect(text("77u/")).toBe("\uFEFF");
});

test("rejects invalid characters, lengths and padding", () => {
  for (const encoded of [
    "Z", "Zg=", "Zg===", "=Zg=", "Zg==Zg==", "Zm=v", "!!!!",
    "8J-YgA==", "8J_YgA==", "Zg==\u00A0", "data:text/plain;base64,Zg==",
  ]) {
    expect(() => decodeBase64(encoded)).toThrow(/Base64/);
  }
});

test("rejects nonzero padding bits instead of silently changing the encoding", () => {
  for (const encoded of ["Zh==", "Zh", "Zm9=", "Zm9"]) {
    expect(() => decodeBase64(encoded)).toThrow(/Base64/);
  }
});

test("round-trips input larger than a function argument list", () => {
  const original = "你好😀\n".repeat(50_000);
  expect(text(encodeBase64(bytes(original)))).toBe(original);
});

test("decodes binary bytes without imposing UTF-8", () => {
  expect(decodeBase64("AP+A")).toEqual(new Uint8Array([0, 255, 128]));
});

test("supports a distinct URL-safe alphabet and optional output padding", () => {
  const binary = new Uint8Array([251, 255]);
  expect(encodeBase64(binary)).toBe("+/8=");
  expect(encodeBase64(binary, { alphabet: "base64url" })).toBe("-_8=");
  expect(encodeBase64(binary, { alphabet: "base64url", omitPadding: true })).toBe("-_8");
  expect(encodeBase64(bytes("f"), { omitPadding: true })).toBe("Zg");
  expect(decodeBase64("-_8", "base64url")).toEqual(binary);
  expect(decodeBase64("-_8=", "base64url")).toEqual(binary);
  for (const invalid of ["+/8=", "-_9=", "-_9", "-_8==", "-_8=\u00a0"]) {
    expect(() => decodeBase64(invalid, "base64url")).toThrow(/Base64/);
  }
});

test("round-trips every byte value and large binary input", () => {
  const binary = Uint8Array.from({ length: 300_000 }, (_, index) => index % 256);
  expect(decodeBase64(encodeBase64(binary))).toEqual(binary);
});

test("generates standard padded Base64 Data URLs with explicit media types", () => {
  expect(createDataUrl(new Uint8Array([255]), "image/png")).toBe("data:image/png;base64,/w==");
  expect(createDataUrl(bytes("你好"), "text/plain;charset=utf-8")).toBe("data:text/plain;charset=utf-8;base64,5L2g5aW9");
  expect(createDataUrl(new Uint8Array())).toBe("data:application/octet-stream;base64,");
});

test("parses Base64 Data URLs, metadata and URL-escaped payloads", () => {
  expect(parseDataUrl("data:image/png;base64,AP%2BA")).toEqual({ mediaType: "image/png", bytes: new Uint8Array([0, 255, 128]) });
  expect(parseDataUrl("DATA:;BASE64,Zg==")).toEqual({ mediaType: "text/plain;charset=US-ASCII", bytes: bytes("f") });
  expect(parseDataUrl("data:;charset=utf-8;base64,5L2g5aW9")).toEqual({ mediaType: "text/plain;charset=utf-8", bytes: bytes("你好") });
  expect(parseDataUrl("data:application/octet-stream;base64,").bytes).toEqual(new Uint8Array());
});

test("rejects malformed Data URLs and metadata", () => {
  for (const invalid of [
    "data:text/plain,Hello", "data:text/plain;base64", "data:image/png;base64,-_8=",
    "data:text/plain;base64,Zh==", "data:text/plain;base64,%zz", "data:text/plain;base64,Zg==#fragment",
    "data:bad type;base64,Zg==", "data:text/plain;name;base64,Zg==",
    "data:text/plain\r\n;base64,Zg==", "data:text/plain;base64;base64,Zg==",
  ]) expect(() => parseDataUrl(invalid)).toThrow();
  for (const invalid of ["text/html,evil", "text/plain;name", "text/plain\n", "image", "text/plain;base64"]) {
    expect(() => createDataUrl(bytes("f"), invalid)).toThrow();
  }
});


test("encodes UTF-8 strings with the selected Base64 output rules", () => {
  expect(encodeString("你好😀")).toBe("5L2g5aW98J+YgA==");
  expect(encodeString("😀", { format: "base64url", omitPadding: true })).toBe("8J-YgA");
  expect(encodeString("f", { format: "data-url" })).toBe("data:text/plain;charset=utf-8;base64,Zg==");
  expect(encodeString("")).toBe("");
});

test("decodes strings without losing BOMs, newlines or nulls", () => {
  expect(decodeString("77u/5L2gCg==")).toBe("\uFEFF你\n");
  expect(decodeString("8J-YgA", "base64url")).toBe("😀");
  expect(decodeString(" \tZg\n")).toBe("f");
  expect(decodeString("AA==")).toBe("\0");
  expect(decodeString("")).toBe("");
});

test("decodes Base64 Data URL strings with validated charset declarations", () => {
  expect(decodeString("data:text/plain;charset=utf%2D8;base64,wqM=", "base64url")).toBe("£");
  expect(decodeString("data:;base64,Zg==")).toBe("f");
  for (const invalid of [
    "data:text/plain;charset=iso-8859-1;base64,wqM=",
    "data:text/plain;charset=us-ascii;base64,wqM=",
    "data:text/plain;charset=%zz;base64,wqM=",
    "data:text/plain,Hello",
  ]) expect(() => decodeString(invalid)).toThrow();
});

test("rejects decoded non-UTF-8 bytes instead of displaying replacement characters", () => {
  for (const encoded of ["/w==", "wK8=", "7aCA", "8J+Y"]) {
    expect(() => decodeString(encoded)).toThrow(/UTF-8/);
  }
});

test("enforces string byte limits before presenting oversized output", () => {
  expect(() => encodeString("a".repeat(10 * 1024 * 1024 + 1))).toThrow(/10 MiB/);
  expect(() => encodeString("你".repeat(4 * 1024 * 1024))).toThrow(/10 MiB/);
  expect(() => decodeString("A".repeat(16 * 1024 * 1024 + 1))).toThrow(/字符/);
});

test("rejects incomplete Unicode instead of silently replacing it", () => {
  for (const input of ["\uD800", "\uDC00", "text\uD800end", "\uD800\uD800", "\uDC00\uD800"]) {
    for (const options of [{}, { format: "base64url" }, { format: "data-url" }] as const) {
      expect(() => encodeString(input, options)).toThrow(/Unicode/);
    }
  }
  expect(decodeString(encodeString("\uD800\uDC00�"))).toBe("𐀀�");
});

test("accepts the exact decoded byte limit and rejects one extra byte", () => {
  const limit = 10 * 1024 * 1024;
  const original = "a".repeat(limit);
  const encoded = Buffer.from(original).toString("base64");
  expect(encodeString(original)).toBe(encoded);
  expect(decodeString(encoded)).toBe(original);
  expect(decodeString(`data:text/plain;charset=utf-8;base64,${encoded}`)).toBe(original);
  const oversized = Buffer.alloc(limit + 1, "a").toString("base64");
  expect(oversized.length).toBeLessThan(16 * 1024 * 1024);
  expect(() => decodeString(oversized)).toThrow(/解码结果超过 10 MiB/);
  expect(() => decodeString(`data:text/plain;charset=utf-8;base64,${oversized}`)).toThrow(/解码结果超过 10 MiB/);
});
