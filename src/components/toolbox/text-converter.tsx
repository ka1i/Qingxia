"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

// A transform may finish immediately or release external work when cancelled.
type TextTransform = (input: string, signal: AbortSignal) => string | Promise<string>;

const conversionDelayMs = 150;
const textareaClassName = "h-40 min-h-32 max-h-[60dvh] resize-y field-sizing-fixed border-muted-foreground/80 bg-background px-3 py-2.5 text-base leading-6 focus-visible:border-foreground focus-visible:ring-foreground/30 aria-invalid:border-destructive md:h-44 md:text-sm dark:bg-background";

type CopyState = "idle" | "pending" | "done" | "failed";
type Conversion = { input: string } & (
  | { status: "idle" | "pending"; output: "" }
  | { status: "ready"; output: string }
  | { status: "error"; output: ""; error: string }
);

const initialConversion: Conversion = { input: "", output: "", status: "idle" };

export function useTextConversion() {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const revision = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const composing = useRef(false);
  const task = useRef<AbortController | null>(null);
  const [state, setState] = useState<Conversion>(initialConversion);
  const [copyState, setCopyState] = useState<CopyState>("idle");

  useEffect(() => () => {
    revision.current += 1;
    if (timer.current !== null) clearTimeout(timer.current);
    task.current?.abort();
  }, []);

  function invalidate() {
    revision.current += 1;
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    task.current?.abort();
    task.current = null;
    setCopyState("idle");
  }

  function update(input: string, transform: TextTransform) {
    invalidate();
    if (input === "" || composing.current) {
      setState({ input, output: "", status: "idle" });
      return;
    }
    setState({ input, output: "", status: "pending" });
    const convertingRevision = revision.current;
    timer.current = setTimeout(async () => {
      timer.current = null;
      if (revision.current !== convertingRevision) return;
      const controller = new AbortController();
      task.current = controller;
      try {
        const output = await transform(input, controller.signal);
        if (revision.current !== convertingRevision) return;
        setState({ input, output, status: "ready" });
      } catch (cause) {
        if (revision.current !== convertingRevision) return;
        setState({
          input,
          output: "",
          status: "error",
          error: cause instanceof Error ? cause.message : "转换失败，请检查输入内容。",
        });
      } finally {
        if (task.current === controller) task.current = null;
      }
    }, conversionDelayMs);
  }

  function clear() {
    composing.current = false;
    invalidate();
    setState(initialConversion);
    inputRef.current?.focus();
  }

  function beginComposition() {
    composing.current = true;
    invalidate();
    setState((previous) => ({ input: previous.input, output: "", status: "idle" }));
  }

  function endComposition() {
    composing.current = false;
  }

  async function copy() {
    if (state.status !== "ready" || !state.output) return;
    const copyingRevision = revision.current;
    setCopyState("pending");
    try {
      await navigator.clipboard.writeText(state.output);
      if (revision.current === copyingRevision) setCopyState("done");
    } catch {
      if (revision.current === copyingRevision) setCopyState("failed");
    }
  }

  return { state, inputRef, copyState, update, clear, copy, beginComposition, endComposition };
}

export function TextConversionPanel({ operation, controller, settings, onInput, title, inputLabel, outputLabel, placeholder, inputClassName = "", outputClassName = "" }: {
  operation: "encode" | "decode";
  controller: ReturnType<typeof useTextConversion>;
  title: string;
  inputLabel: string;
  outputLabel: string;
  placeholder: string;
  inputClassName?: string;
  outputClassName?: string;
  settings: ReactNode;
  onInput: (value: string) => void;
}) {
  const id = useId();
  const { state, inputRef, copyState } = controller;
  const encoding = operation === "encode";
  const action = encoding ? "编码" : "解码";
  const error = state.status === "error" ? state.error : "";

  return (
    <section aria-labelledby={`${id}-title`} className="min-w-0 space-y-5">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 id={`${id}-title`} className="text-base font-medium">{title}</h2>
        <Button variant="ghost" size="sm" className="h-8 text-sm" aria-label={`清空${action}`} onClick={controller.clear}>
          清空
        </Button>
      </div>
      {settings}
      <div>
        <label htmlFor={`${id}-input`} className="mb-2 block text-sm font-medium">{inputLabel}</label>
        <Textarea
          ref={inputRef}
          id={`${id}-input`}
          value={state.input}
          onChange={(event) => onInput(event.target.value)}
          onCompositionStart={controller.beginComposition}
          onCompositionEnd={(event) => {
            controller.endComposition();
            onInput(event.currentTarget.value);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder={placeholder}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className={`${textareaClassName} ${inputClassName}`}
        />
        {error && <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      </div>
      <div>
        <div className="mb-2 flex min-h-8 items-center justify-between gap-2">
          <label htmlFor={`${id}-output`} className="text-sm font-medium">{outputLabel}</label>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-sm"
            aria-label={`复制${action}结果`}
            disabled={state.status !== "ready" || !state.output || copyState === "pending"}
            onClick={controller.copy}
          >
            {copyState === "done" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copyState === "done" ? "已复制" : copyState === "pending" ? "复制中…" : "复制"}
          </Button>
        </div>
        <Textarea
          id={`${id}-output`}
          value={state.output}
          readOnly
          placeholder={state.status === "pending" ? `正在${action}…` : `${action}结果会显示在这里`}
          spellCheck={false}
          className={`${textareaClassName} bg-muted/50 dark:bg-muted/40 ${outputClassName}`}
        />
        <p role="status" className={copyState === "failed" ? "mt-2 text-sm text-destructive" : "sr-only"}>
          {copyState === "failed" ? "复制失败，请手动选择并复制结果。" : copyState === "done" ? "已复制结果" : state.status === "pending" ? `正在${action}` : state.status === "ready" ? `${action}完成` : ""}
        </p>
      </div>
    </section>
  );
}
