import { describe, expect, it } from "vitest";
import { createBpeEncoder, parseVocabulary } from "./bpe";

function vocabulary(pieces: readonly string[]) {
  return new Map(pieces.map((piece, rank) => [piece, rank]));
}

describe("ranked adjacent byte-pair merging", () => {
  it("merges the lowest rank first instead of taking a longest-prefix match", () => {
    const encode = createBpeEncoder(vocabulary(["a", "b", "c", "bc", "ab", "bca"]), /.+/gu);
    expect(Array.from(encode("abca"))).toHaveLength(2);
  });

  it("resolves equal-ranked candidates from the left and discards obsolete neighbors", () => {
    const encode = createBpeEncoder(vocabulary(["a", "b", "aa", "aab"]), /.+/gu);
    expect(Array.from(encode("aaab"))).toHaveLength(3);
    expect(Array.from(encode("aabaaab"))).toHaveLength(4);
  });

  it("does not merge across regex boundaries and preserves empty input", () => {
    const encode = createBpeEncoder(vocabulary(["a", "b", "ab"]), /./gu);
    expect(Array.from(encode(""))).toHaveLength(0);
    expect(Array.from(encode("ab"))).toHaveLength(2);
  });

  it("starts from UTF-8 bytes rather than Unicode code points", () => {
    const ranks = vocabulary(Array.from({ length: 256 }, (_, i) => String.fromCharCode(i)));
    const encode = createBpeEncoder(ranks, /.+/gu);
    expect(Array.from(encode("你😀"))).toHaveLength(7);
    expect(Array.from(encode("\uD800"))).toHaveLength(3);
    expect(Array.from(encode("\uD800\uDC00"))).toHaveLength(4);
  });
});

it("parses base64 byte sequences and rank zero without interpreting bytes as UTF-8", () => {
  expect(parseVocabulary("YQ== 0\n/w== 1\n")).toEqual(new Map([["a", 0], ["\xff", 1]]));
  expect(() => parseVocabulary("not a vocabulary")).toThrow();
});

it("emits exact byte spans and IDs in left-to-right order after ranked merging", () => {
  const encode = createBpeEncoder(vocabulary(["a", "b", "c", "bc", "ab", "bca"]), /.+/gu);
  expect(Array.from(encode("abca"))).toEqual([{ id: 0, bytes: "a" }, { id: 5, bytes: "bca" }]);
});
