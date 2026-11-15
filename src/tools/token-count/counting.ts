import type { TokenAnalysis } from "./counter";
import { validateText } from "./input";

export type CountRequest = { id: number; input: string };
export type CountResponse = { id: number } & ({ analysis: TokenAnalysis; error?: never } | { error: string; analysis?: never });

const countTimeoutMs = 15_000;
const workerFailure = "计数失败，请重试；若仍失败，请重新加载页面。";

type PendingCount = {
  id: number;
  resolve: (analysis: TokenAnalysis) => void;
  reject: (cause: Error) => void;
  cleanup: () => void;
};

export function createTokenCounter() {
  let worker: Worker | undefined;
  let pending: PendingCount | undefined;
  let revision = 0;
  let disposed = false;

  function cancel() {
    const current = pending;
    pending = undefined;
    current?.cleanup();
    current?.reject(new DOMException("Token count cancelled", "AbortError"));
  }

  function fail(message = workerFailure) {
    worker?.terminate();
    worker = undefined;
    const current = pending;
    pending = undefined;
    current?.cleanup();
    current?.reject(new Error(message));
  }

  function getWorker() {
    if (worker) return worker;
    worker = new Worker(new URL("./counter.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<CountResponse>) => {
      const response = event.data;
      if (!pending || pending.id !== response.id) return;
      const current = pending;
      pending = undefined;
      current.cleanup();
      if (response.error !== undefined) {
        worker?.terminate();
        worker = undefined;
        current.reject(new Error(response.error));
      } else {
        current.resolve(response.analysis);
      }
    };
    worker.onerror = (event) => { event.preventDefault(); fail(); };
    worker.onmessageerror = () => fail();
    return worker;
  }

  async function analyze(input: string, signal: AbortSignal): Promise<TokenAnalysis> {
    if (disposed || signal.aborted) throw new DOMException("Token count cancelled", "AbortError");
    validateText(input);
    cancel();
    return new Promise((resolve, reject) => {
      const id = ++revision;
      const timeout = setTimeout(() => fail("计数超时，请缩短文本后重试。"), countTimeoutMs);
      const abort = () => { if (pending?.id === id) cancel(); };
      pending = { id, resolve, reject, cleanup: () => {
        clearTimeout(timeout);
        signal.removeEventListener("abort", abort);
      } };
      signal.addEventListener("abort", abort, { once: true });
      try {
        getWorker().postMessage({ id, input } satisfies CountRequest);
      } catch {
        fail();
      }
    });
  }

  function dispose() {
    disposed = true;
    cancel();
    worker?.terminate();
    worker = undefined;
  }

  return { analyze, dispose };
}
