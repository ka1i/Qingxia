import { decodeString, encodeString } from "./codec";
import type { WorkerRequest, WorkerResponse } from "./conversion";

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  let result: WorkerResponse;
  try {
    const output = request.operation === "encode"
      ? encodeString(request.input, request.options)
      : decodeString(request.input, request.alphabet);
    result = { output };
  } catch (cause) {
    result = { error: cause instanceof Error ? cause.message : "转换失败，请检查输入内容。" };
  }
  self.postMessage(result);
};
