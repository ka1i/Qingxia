import { createTextAnalyzer, type TokenAnalysis } from "./counter";
import type { CountRequest, CountResponse } from "./counting";

// Canonical o200k_base hash; license and provenance: THIRD_PARTY_NOTICES at the repository root.
const vocabularyHash = "446a9538cb6c348e3516120d7c08b09f57c36495e2acfffe59a5bf8b0cfb1a2d";
let counter: Promise<(text: string) => TokenAnalysis> | undefined;
let latestId = 0;

function loadCounter() {
  if (!counter) {
    counter = (async () => {
      const response = await fetch("/tokenizers/o200k_base.tiktoken");
      if (!response.ok) throw new Error("词表加载失败。");
      const data = await response.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", data);
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
      if (hash !== vocabularyHash) throw new Error("词表校验失败。");
      return createTextAnalyzer(new TextDecoder().decode(data));
    })();
    counter.catch(() => { counter = undefined; });
  }
  return counter;
}

self.onmessage = async (event: MessageEvent<CountRequest>) => {
  const { id, input } = event.data;
  latestId = id;
  let response: CountResponse;
  try {
    const analyze = await loadCounter();
    if (latestId !== id) return;
    response = { id, analysis: analyze(input) };
  } catch {
    response = { id, error: "分词器加载或计数失败，请重试。" };
  }
  if (latestId === id) self.postMessage(response);
};
