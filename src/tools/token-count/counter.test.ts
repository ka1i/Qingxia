import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createTextAnalyzer, maxPreviewTokens } from "./counter";
import { maxInputLength } from "./input";

// Reference counts were cross-checked against tiktoken WASM 1.0.22.
const fixtures = [
  ["", 0],
  ["hello world", 2],
  ["你好，世界！", 4],
  ["😀 👨‍👩‍👧‍👦 🏳️‍🌈", 19],
  ["e\u0301 é", 3],
  ["\r\n\t  \n", 2],
  ["<|endoftext|> <|im_start|>", 13],
  ["ياخشىمۇسىز دۇنيا", 9],
  ['{"name":"轻匣","ok":true}', 11],
  ["const foo = (x) => x ** 2;", 12],
  ["a\u0085b", 4],
  ["a\uFEFFb", 3],
  ["word'ſ", 3],
  ["WE'RE I'M CAN'T", 7],
  ["a\u00a0b", 3],
  ["\uD800", 1],
  ["a\uDC00b", 3],
  ["\u0000hello\u0000", 3],
  ["\n \n \t\n", 2],
  ["हिन्दी ภาษาไทย 한글", 7],
  ["a".repeat(1000), 125],
  [" ".repeat(1000), 9],
] as const;

const analyze = createTextAnalyzer(readFileSync(new URL("../../../public/tokenizers/o200k_base.tiktoken", import.meta.url), "utf8"));

it.each(fixtures)("counts literal text %j without trimming or special-token interpretation", (text, expected) => {
  expect(analyze(text).count).toBe(expected);
});

it("rejects oversized input before tokenizing and recovers", () => {
  expect(() => analyze("a".repeat(maxInputLength + 1))).toThrow("过长");
  expect(analyze("hello world").count).toBe(2);
});

it("returns reference IDs, characters and aligned map fragments for the supplied example", () => {
  const result = analyze("120K你好呀");
  expect(result.count).toBe(4);
  expect(result.characters).toBe(7);
  expect(result.tokenIds).toEqual([6106, 42, 177519, 167763]);
  expect(result.segments).toEqual([
    { text: "120", start: 0, end: 1 },
    { text: "K", start: 1, end: 2 },
    { text: "你好", start: 2, end: 3 },
    { text: "呀", start: 3, end: 4 },
  ]);
  expect(result.truncated).toBe(false);
});

it("keeps UTF-8 and composite graphemes intact when their bytes span multiple tokens", () => {
  for (const text of ["🫠", "👩🏽‍💻", "🇨🇳", "e\u0301", "ياخشىمۇسىز", "\uFEFFhello", "a\uD800b", "<script>alert(1)</script>"]) {
    const result = analyze(text);
    expect(result.segments.map(segment => segment.text).join("")).toBe(text.toWellFormed());
    expect(result.characters).toBe(Array.from(text).length);
    expect(result.count).toBe(result.tokenIds.length);
  }
  expect(analyze("🫠").tokenIds).toEqual([4103, 104, 254]);
  expect(analyze("🫠").segments).toEqual([{ text: "🫠", start: 0, end: 3 }]);
  expect(analyze("👩🏽‍💻").segments).toHaveLength(1);
});

it("bounds preview output while retaining exact full counts and discards incomplete trailing UTF-8", () => {
  const text = "hello\n".repeat(499) + "hello🫠";
  const result = analyze(text);
  expect(result.count).toBe(1002);
  expect(result.characters).toBe(3000);
  expect(result.tokenIds).toHaveLength(maxPreviewTokens);
  expect(result.truncated).toBe(true);
  expect(result.segments.map(segment => segment.text).join("")).toBe(text.slice(0, -2));
  expect(analyze("a ".repeat(1000)).count).toBe(1001);
});

it("matches the official Show example text using o200k_base", () => {
  const text = "Many words map to one token, but some don't: indivisible.\n\nUnicode characters like emojis may be split into many tokens containing the underlying bytes: 🤚🏾\n\nSequences of characters commonly found next to each other may be grouped together: 1234567890";
  const result = analyze(text);
  expect(result.count).toBe(53);
  expect(result.characters).toBe(250);
  expect(result.tokenIds).toEqual([12488, 6391, 4014, 316, 1001, 6602, 11, 889, 1236, 4128, 25, 3862, 181386, 364, 61064, 9862, 1299, 166700, 1340, 413, 12648, 1511, 1991, 20290, 15683, 290, 27899, 11643, 25, 93643, 248, 52622, 122, 279, 168191, 328, 9862, 22378, 2491, 2613, 316, 2454, 1273, 1340, 413, 73263, 4717, 25, 220, 7633, 19354, 29338, 15]);
  expect(result.segments.map(segment => segment.text).join("")).toBe(text);
  const emoji = result.segments.find(segment => segment.text === "🤚🏾");
  expect(emoji).toBeDefined();
  expect(result.tokenIds.slice(emoji!.start, emoji!.end)).toEqual([93643, 248, 52622, 122]);
  expect(result.segments.slice(-4).map(segment => segment.text)).toEqual(["123", "456", "789", "0"]);
  expect(result.truncated).toBe(false);
});

it.each([
  ["👩🏽‍💻", ""],
  ["🇨🇳", ""],
  ["helloe\u0301", "hello"],
])("omits a grapheme crossing the preview boundary: %s", (tail, visibleTail) => {
  const prefix = "hello\n".repeat(499);
  const result = analyze(prefix + tail);
  expect(result.truncated).toBe(true);
  expect(result.tokenIds).toHaveLength(maxPreviewTokens);
  expect(result.segments.map(segment => segment.text).join("")).toBe(prefix + visibleTail);
});

it("matches reference token IDs for Uyghur text", () => {
  const result = analyze("ياخشىمۇسىز دۇنيا");
  expect(result.tokenIds).toEqual([5778, 1357, 47489, 137274, 29343, 1142, 1342, 9425, 85123]);
  expect(result.count).toBe(9);
  expect(result.characters).toBe(16);
  expect(result.segments.map(segment => segment.text).join("")).toBe("ياخشىمۇسىز دۇنيا");
});

// Reference IDs: tiktoken 0.14.0 encode_ordinary, official macOS ARM wheel.
// These characters span Unicode 15–17 so host Unicode updates cannot change counts.
it.each([
  ["a\u088f's", [64, 156, 95, 237, 6, 82]],
  ["a\u0c5c's", [64, 660, 250, 6, 82]],
  ["a\u0cdc's", [64, 670, 250, 6, 82]],
  ["a\ua7ce's", [64, 166, 253, 236, 6, 82]],
  ["a\ua7cf's", [64, 166, 253, 237, 6, 82]],
  ["a\ud807\udf02's", [64, 172, 239, 120, 224, 885]],
  ["a\ud839\udcd0's", [64, 172, 252, 241, 238, 885]],
  ["a\u1c89's", [64, 157, 110, 231, 885]],
  ["a\ud801\uddc0's", [64, 172, 238, 245, 222, 885]],
  ["a\ud818\udd00's", [64, 172, 244, 226, 222, 885]],
  ["a\ud807\udde0's", [64, 172, 239, 115, 254, 6, 82]],
  ["a\ud839\udec0's", [64, 172, 252, 249, 222, 6, 82]],
  ["a\ud807\udf50's", [64, 172, 239, 121, 238, 885]],
  ["a\ud839\udcf0's", [64, 172, 252, 46859, 885]],
  ["a\ud81b\udd70's", [64, 172, 244, 113, 108, 885]],
  ["a\ud833\udcf0's", [64, 172, 250, 111, 108, 885]],
  ["a\ud807\udf00's", [64, 172, 239, 120, 222, 885]],
  ["a\ud818\udd1e's", [64, 172, 244, 226, 252, 885]],
  ["a\ud839\udee3's", [64, 172, 252, 249, 96, 6, 82]],
] as const)("matches official IDs independently of host Unicode categories: %j", (text, ids) => {
  const result = analyze(text);
  expect(result.tokenIds).toEqual(ids);
  expect(result.count).toBe(ids.length);
});
