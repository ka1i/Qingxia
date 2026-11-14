import { decodeString, encodeString, type Base64Alphabet, type StringEncodingOptions } from "./codec";

export type ConversionRequest =
  | { operation: "encode"; options: StringEncodingOptions }
  | { operation: "decode"; alphabet: Base64Alphabet };
export type WorkerRequest = ConversionRequest & { input: string };
export type WorkerResponse = { output: string; error?: never } | { error: string; output?: never };

// Bound synchronous work; larger conversions must leave the UI thread responsive.
const workerThreshold = 256 * 1024;
const workerFailure = "后台计算暂时不可用，请重新加载页面或缩短输入后重试。";

export async function convert(input: string, request: ConversionRequest, signal: AbortSignal): Promise<string> {
  if (signal.aborted) throw new DOMException("Conversion cancelled", "AbortError");
  if (input.length < workerThreshold) {
    return request.operation === "encode" ? encodeString(input, request.options) : decodeString(input, request.alphabet);
  }
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./codec.worker.ts", import.meta.url), { type: "module" });
    } catch {
      reject(new Error(workerFailure));
      return;
    }

    function cleanup() {
      signal.removeEventListener("abort", cancel);
      worker.terminate();
    }

    function cancel() {
      cleanup();
      reject(new DOMException("Conversion cancelled", "AbortError"));
    }

    function fail() {
      cleanup();
      reject(new Error(workerFailure));
    }

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      cleanup();
      const result = event.data;
      if (result.error !== undefined) reject(new Error(result.error));
      else resolve(result.output);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      fail();
    };
    worker.onmessageerror = fail;
    signal.addEventListener("abort", cancel, { once: true });
    try {
      worker.postMessage({ ...request, input } satisfies WorkerRequest);
    } catch {
      fail();
    }
  });
}
