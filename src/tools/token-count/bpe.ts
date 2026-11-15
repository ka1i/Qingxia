export type EncodedToken = { readonly id: number; readonly bytes: string };

type Merge = { start: number; end: number; rank: number };

function precedes(a: Merge, b: Merge) {
  return a.rank < b.rank || (a.rank === b.rank && a.start < b.start);
}

class MergeHeap {
  private entries: Merge[] = [];

  push(entry: Merge) {
    const entries = this.entries;
    let index = entries.length;
    entries.push(entry);
    while (index > 0) {
      const parent = (index - 1) >>> 1;
      if (!precedes(entry, entries[parent])) break;
      entries[index] = entries[parent];
      index = parent;
    }
    entries[index] = entry;
  }

  pop(): Merge | undefined {
    const entries = this.entries;
    const first = entries[0];
    const last = entries.pop();
    if (!entries.length || !last) return first;
    let index = 0;
    while (index * 2 + 1 < entries.length) {
      let child = index * 2 + 1;
      if (child + 1 < entries.length && precedes(entries[child + 1], entries[child])) child++;
      if (!precedes(entries[child], last)) break;
      entries[index] = entries[child];
      index = child;
    }
    entries[index] = last;
    return first;
  }
}

export function parseVocabulary(source: string): Map<string, number> {
  const ranks = new Map<string, number>();
  for (const line of source.trimEnd().split("\n")) {
    const match = /^([A-Za-z0-9+/]+={0,2}) (\d+)$/.exec(line);
    if (!match) throw new Error("无效的分词词表。");
    const rank = Number(match[2]);
    const bytes = atob(match[1]);
    if (!Number.isSafeInteger(rank) || ranks.has(bytes)) throw new Error("无效的分词词表。");
    ranks.set(bytes, rank);
  }
  return ranks;
}

export function createBpeEncoder(ranks: ReadonlyMap<string, number>, splitPattern: RegExp) {
  const encoder = new TextEncoder();
  const pattern = new RegExp(splitPattern.source, splitPattern.flags);
  let maxTokenBytes = 0;
  for (const key of ranks.keys()) maxTokenBytes = Math.max(maxTokenBytes, key.length);
  const cache = new Map<string, readonly EncodedToken[]>();

  function encodePiece(piece: string): readonly EncodedToken[] {
    const encoded = encoder.encode(piece);
    let bytes = "";
    // Avoid argument-count limits for long regex pieces; keys preserve every byte.
    for (let i = 0; i < encoded.length; i += 8192) bytes += String.fromCharCode(...encoded.subarray(i, i + 8192));
    const cached = cache.get(bytes);
    if (cached) return cached;
    const direct = ranks.get(bytes);
    if (direct !== undefined) return [{ id: direct, bytes }];

    const size = bytes.length;
    const next = new Int32Array(size + 1);
    const previous = new Int32Array(size + 1);
    for (let i = 0; i <= size; i++) { next[i] = i + 1; previous[i] = i - 1; }
    next[size] = -1;
    const heap = new MergeHeap();

    function consider(start: number) {
      if (start < 0 || next[start] < 0 || next[start] >= size) return;
      const end = next[next[start]];
      if (end - start > maxTokenBytes) return;
      const rank = ranks.get(bytes.slice(start, end));
      if (rank !== undefined) heap.push({ start, end, rank });
    }

    for (let i = 0; i < size - 1; i++) consider(i);
    let merge: Merge | undefined;
    while ((merge = heap.pop())) {
      const { start, end } = merge;
      const right = next[start];
      // A neighboring merge may have invalidated this queued candidate.
      if (right < 0 || right >= size || next[right] !== end) continue;
      next[start] = end;
      next[right] = -1;
      previous[end] = start;
      consider(previous[start]);
      consider(start);
    }

    const tokens: EncodedToken[] = [];
    for (let start = 0; start < size; start = next[start]) {
      const tokenBytes = bytes.slice(start, next[start]);
      const id = ranks.get(tokenBytes);
      if (id === undefined) throw new Error("词表缺少必要的字节词元。");
      tokens.push({ id, bytes: tokenBytes });
    }

    // Bound both entry count and retained key length across successive encodings.
    if (bytes.length <= 256) {
      if (cache.size >= 2048) cache.clear();
      cache.set(bytes, tokens);
    }
    return tokens;
  }

  return function* encode(input: string): Generator<EncodedToken> {
    const text = input.toWellFormed();
    let offset = 0;
    for (const match of text.matchAll(pattern)) {
      if (match.index !== offset || !match[0]) throw new Error("切词规则未覆盖完整文本。");
      yield* encodePiece(match[0]);
      offset += match[0].length;
    }
    if (offset !== text.length) throw new Error("切词规则未覆盖完整文本。");
  };
}
