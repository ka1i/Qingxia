"use client";

import { useEffect, useRef, useState } from "react";
import type { TokenAnalysis } from "./counter";
import { maxInputLength, validateText } from "./input";
import { createTokenCounter } from "./counting";

type CountState =
  | { status: "empty" }
  | { status: "composing" | "pending"; previous?: TokenAnalysis }
  | { status: "ready"; analysis: TokenAnalysis }
  | { status: "error"; error: string };
const countDelayMs = 150;

export function useTokenCounter() {
  const [input, setInput] = useState("");
  const [state, setState] = useState<CountState>({ status: "empty" });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const client = useRef<ReturnType<typeof createTokenCounter> | null>(null);
  const revision = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const task = useRef<AbortController | null>(null);
  const composing = useRef(false);

  useEffect(() => {
    const counter = createTokenCounter();
    client.current = counter;
    return () => {
      revision.current += 1;
      clearTimeout(timer.current);
      task.current?.abort();
      counter.dispose();
      client.current = null;
    };
  }, []);

  function invalidate() {
    revision.current += 1;
    clearTimeout(timer.current);
    timer.current = undefined;
    task.current?.abort();
    task.current = null;
  }

  function markPending(status: "composing" | "pending") {
    setState(current => ({
      status,
      previous: current.status === "ready" ? current.analysis
        : current.status === "pending" || current.status === "composing" ? current.previous : undefined,
    }));
  }

  function update(next: string) {
    invalidate();
    setInput(next);
    if (!next) { setState({ status: "empty" }); return; }
    try { validateText(next); } catch (cause) {
      setState({ status: "error", error: (cause as Error).message });
      return;
    }
    if (composing.current) { markPending("composing"); return; }
    markPending("pending");
    const countingRevision = revision.current;
    timer.current = setTimeout(async () => {
      timer.current = undefined;
      const controller = new AbortController();
      task.current = controller;
      try {
        if (!client.current) throw new Error("计数暂时不可用，请重试。");
        const analysis = await client.current.analyze(next, controller.signal);
        if (countingRevision === revision.current) setState({ status: "ready", analysis });
      } catch (cause) {
        if (countingRevision === revision.current) setState({ status: "error", error: cause instanceof Error ? cause.message : "计数失败，请重试。" });
      } finally {
        if (task.current === controller) task.current = null;
      }
    }, countDelayMs);
  }

  function beginComposition() {
    composing.current = true;
    invalidate();
    markPending("composing");
  }

  function endComposition(input: string) {
    composing.current = false;
    update(input);
  }

  function clear() {
    composing.current = false;
    update("");
    inputRef.current?.focus();
  }

  return { input, state, inputRef, update, beginComposition, endComposition, clear, tooLong: input.length > maxInputLength };
}
