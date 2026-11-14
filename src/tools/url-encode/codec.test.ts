import { describe, expect, it } from "vitest";
import { decodeUrl, encodeUrl } from "./codec";

describe("URL percent encoding", () => {
  it("defaults to component encoding for parameter values", () => {
    expect(encodeUrl("你好😀 a+b&c=/")).toBe("%E4%BD%A0%E5%A5%BD%F0%9F%98%80%20a%2Bb%26c%3D%2F");
    expect(decodeUrl("%e4%bd%a0%e5%a5%bd%F0%9F%98%80%20a%2Bb%26c%3D%2F")).toBe("你好😀 a+b&c=/");
  });

  it("preserves URL structure only in complete URL mode", () => {
    expect(encodeUrl("https://example.com/你好?q=a b&x=+#片段", "url")).toBe("https://example.com/%E4%BD%A0%E5%A5%BD?q=a%20b&x=+#%E7%89%87%E6%AE%B5");
    expect(decodeUrl("https://example.com/%E4%BD%A0?q=%2f%3F%26%3d%23%2B", "url")).toBe("https://example.com/你?q=%2f%3F%26%3d%23%2B");
    expect(decodeUrl("%2f%3F%26%3d%23%2B")).toBe("/?&=#+");
  });

  it("converts one layer without form-urlencoded space conversion or trimming", () => {
    expect(encodeUrl(" %20+\n")).toBe("%20%2520%2B%0A");
    expect(decodeUrl(" %2520+a%20b\n")).toBe(" %20+a b\n");
    expect(encodeUrl("AZaz09-_.!~*'()")).toBe("AZaz09-_.!~*'()");
    expect(decodeUrl("你好😀")).toBe("你好😀");
    expect(encodeUrl("")).toBe("");
    expect(decodeUrl("")).toBe("");
  });

  it.each(["%", "%2", "%GG", "%FF", "%C0%AF", "%ED%A0%80", "%E4%BD", "%F4%90%80%80"])("rejects malformed encoding %s in both modes", (value) => {
    expect(() => decodeUrl(value)).toThrow(/百分号|UTF-8/);
    expect(() => decodeUrl(value, "url")).toThrow(/百分号|UTF-8/);
  });

  it.each(["\uD800", "\uDC00"])("rejects lone surrogate input %j without replacing it", (value) => {
    expect(() => encodeUrl(value)).toThrow(/Unicode/);
    expect(() => encodeUrl(value, "url")).toThrow(/Unicode/);
  });

  it.each(["component", "url"] as const)("round-trips expanded output at the text limit in %s mode", (mode) => {
    const limit = 1024 * 1024;
    for (const input of ["a".repeat(limit), " ".repeat(limit), "中".repeat(limit), "😀".repeat(limit / 2)]) {
      const encoded = encodeUrl(input, mode);
      expect(decodeUrl(encoded, mode)).toBe(input);
    }
  });

  it.each(["component", "url"] as const)("limits original text and decoded text in %s mode", (mode) => {
    const limit = 1024 * 1024;
    expect(() => encodeUrl("a".repeat(limit + 1), mode)).toThrow(/过长/);
    expect(() => encodeUrl("😀".repeat(limit / 2 + 1), mode)).toThrow(/过长/);
    expect(() => decodeUrl("a".repeat(limit + 1), mode)).toThrow(/解码结果过长/);
    expect(() => decodeUrl("%E4%B8%AD".repeat(limit) + "a", mode)).toThrow(/编码文本过长/);
    expect(() => decodeUrl("%F0%9F%98%80".repeat(limit / 2 + 1), mode)).toThrow(/解码结果过长/);
  });
});
