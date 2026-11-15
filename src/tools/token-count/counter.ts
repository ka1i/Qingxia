import { createBpeEncoder, parseVocabulary, type EncodedToken } from "./bpe";
import { unicodeCategories } from "./unicode";
import { validateText } from "./input";

// Match tiktoken 0.14.0 using fixed Unicode 16 categories, including White_Space.
// Native JS properties follow the host Unicode version and can change token IDs.
// The long s (ſ) participates in Unicode case folding of the contraction 's.
const contraction = "'(?:[sSſ]|[tT]|[rR][eE]|[vV][eE]|[mM]|[lL][lL]|[dD])";
const { L, N, Lu, Lt, Lm, Lo, Ll, M, White_Space } = unicodeCategories;
const whitespace = `[${White_Space}]`;
const notWhitespace = `[^${White_Space}]`;
const splitPattern = new RegExp([
  String.raw`[^\r\n${L}${N}]?[${Lu}${Lt}${Lm}${Lo}${M}]*[${Ll}${Lm}${Lo}${M}]+(?:${contraction})?`,
  String.raw`[^\r\n${L}${N}]?[${Lu}${Lt}${Lm}${Lo}${M}]+[${Ll}${Lm}${Lo}${M}]*(?:${contraction})?`,
  String.raw`[${N}]{1,3}`,
  String.raw` ?[^${White_Space}${L}${N}]+[\r\n/]*`,
  String.raw`${whitespace}*[\r\n]+`,
  String.raw`${whitespace}+(?!${notWhitespace})`,
  String.raw`${whitespace}+`,
].join("|"), "gu");

export const maxPreviewTokens = 1000;

// The half-open [start, end) indexes refer to tokenIds. A complete grapheme can
// overlap several byte-level tokens; its visible text must never be decoded per token.
export type TokenSegment = { text: string; start: number; end: number };
export type TokenAnalysis = {
  count: number;
  characters: number;
  tokenIds: number[];
  segments: TokenSegment[];
  truncated: boolean;
};

function buildPreview(tokens: readonly EncodedToken[], input: string): TokenSegment[] {
  const ends: number[] = [];
  let totalBytes = 0;
  for (const token of tokens) { totalBytes += token.bytes.length; ends.push(totalBytes); }
  const encoder = new TextEncoder();
  const segments: TokenSegment[] = [];
  let offset = 0;
  let start = 0;
  // Segment the original text: a complete UTF-8 prefix can still split a
  // grapheme (skin tones, ZWJ sequences, flags, or combining accents).
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(input.toWellFormed())) {
    const length = encoder.encode(segment).length;
    if (offset + length > totalBytes) break;
    while (ends[start] <= offset) start++;
    offset += length;
    let end = start + 1;
    while (ends[end - 1] < offset) end++;
    const previous = segments.at(-1);
    if (previous && previous.start === start && previous.end === end) previous.text += segment;
    else segments.push({ text: segment, start, end });
  }
  return segments;
}

export function createTextAnalyzer(vocabulary: string) {
  const encode = createBpeEncoder(parseVocabulary(vocabulary), splitPattern);
  return (input: string): TokenAnalysis => {
    validateText(input);
    let count = 0;
    // Count Unicode code points, so a surrogate pair is one character.
    const characters = Array.from(input).length;
    const tokens: EncodedToken[] = [];
    for (const token of encode(input)) {
      count++;
      if (tokens.length < maxPreviewTokens) tokens.push(token);
    }
    return {
      count,
      characters,
      tokenIds: tokens.map(token => token.id),
      segments: buildPreview(tokens, input),
      truncated: count > tokens.length,
    };
  };
}
