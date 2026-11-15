"use client";

import { useId } from "react";
import { Info, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useTokenCounter } from "./use-counter";

const format = new Intl.NumberFormat("en");
const tokenColors = [
  "bg-teal-200/70 dark:bg-teal-800/60",
  "bg-violet-200/70 dark:bg-violet-800/60",
  "bg-amber-200/70 dark:bg-amber-800/60",
  "bg-sky-200/70 dark:bg-sky-800/60",
  "bg-rose-200/70 dark:bg-rose-800/60",
];
const resultClassName = "min-h-0 flex-1 overflow-auto rounded-md border bg-muted/40 px-3 py-3 text-base leading-7 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:text-sm";

export default function TokenCountTool() {
  const id = useId();
  const counter = useTokenCounter();
  const { input, state, inputRef, tooLong } = counter;
  const analysis = state.status === "ready" ? state.analysis : undefined;
  const updating = state.status === "pending" || state.status === "composing";
  const preview = analysis ?? (updating ? state.previous : undefined);
  const count = analysis?.count ?? (state.status === "empty" ? 0 : undefined);
  const characters = analysis?.characters ?? (state.status === "empty" ? 0 : undefined);
  const error = state.status === "error" ? state.error : undefined;
  const busy = state.status === "pending";
  const placeholder = busy ? "正在分词…" : "分词结果会显示在这里";

  return (
    <section aria-label="Token 计数工作区" className="grid min-w-0 items-start gap-6 md:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1">
          <label htmlFor={`${id}-input`} className="sr-only">待统计文本</label>
          <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-sm">
                <span className="text-muted-foreground">Token 数</span>
                <Tooltip>
                  <TooltipTrigger render={<Button variant="ghost" size="icon" className="size-7 pointer-coarse:size-11" aria-label="计数范围" />}>
                    <Info className="size-3.5" aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipContent>使用 o200k_base（GPT-5），仅统计当前文本，不含消息包装、图片及工具调用的额外用量。</TooltipContent>
                </Tooltip>
              </div>
              <output aria-label="Token 数" aria-busy={busy} className="text-2xl font-semibold tabular-nums">{count === undefined ? "—" : format.format(count)}</output>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-sm">
                <span className="text-muted-foreground">字符数</span>
                <Tooltip>
                  <TooltipTrigger render={<Button variant="ghost" size="icon" className="size-7 pointer-coarse:size-11" aria-label="字符统计方式" />}>
                    <Info className="size-3.5" aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipContent>按 Unicode 码点统计；组合 Emoji 可能包含多个码点。</TooltipContent>
                </Tooltip>
              </div>
              <output aria-label="字符数" aria-busy={busy} className="text-2xl font-semibold tabular-nums">{characters === undefined ? "—" : format.format(characters)}</output>
            </div>
          </div>
        </div>
        <div className="relative">
          <Textarea
            id={`${id}-input`}
            ref={inputRef}
            dir="auto"
            value={input}
            onChange={event => counter.update(event.target.value)}
            onCompositionStart={counter.beginComposition}
            onCompositionEnd={event => counter.endComposition(event.currentTarget.value)}
            aria-invalid={tooLong || undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            placeholder="输入或粘贴要统计的文本…"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-auto min-h-64 max-h-96 resize-none field-sizing-content border-muted-foreground/80 bg-background py-3 pl-3 pr-12 text-base leading-7 focus-visible:border-foreground focus-visible:ring-foreground/30 md:min-h-96 md:max-h-[36rem] md:text-sm dark:bg-background"
          />
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1 size-8 text-muted-foreground hover:text-foreground pointer-coarse:size-11"
            aria-label="清空文本"
            title="清空文本"
            onClick={counter.clear}
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>
        {error && <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</p>
          {!tooLong && <Button variant="ghost" className="h-9 text-sm pointer-coarse:min-h-11" aria-label="重试计数" onClick={() => counter.update(input)}><RotateCcw aria-hidden="true" />重试</Button>}
        </div>}
        <p role="status" className="sr-only">{busy ? "正在计数…" : ""}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="grid min-h-[28rem] max-h-[42rem] grid-rows-2 gap-4 overflow-hidden md:min-h-[27rem] md:max-h-[40.5rem]">
          <section aria-label="Token Map" className="flex min-h-0 min-w-0 flex-col gap-1.5">
            <h2 className="flex min-h-9 items-center text-base font-semibold">Token Map</h2>
            <div role="group" aria-label="彩色分词文本" aria-busy={updating} tabIndex={0} className={resultClassName} dir="auto">
              {preview ? <div className={cn("whitespace-pre-wrap [overflow-wrap:anywhere] [unicode-bidi:plaintext]", updating && "opacity-50")}>{preview.segments.map((segment, index) => (
                <span
                  key={index}
                  className={tokenColors[segment.start % tokenColors.length]}
                  title={`Token IDs: ${preview.tokenIds.slice(segment.start, segment.end).join(", ")}`}
                >{segment.text}</span>
              ))}</div> : <p className="text-muted-foreground">{placeholder}</p>}
            </div>
          </section>
          <section aria-label="Token IDs" className="flex min-h-0 min-w-0 flex-col gap-1.5">
            <h2 className="flex min-h-9 items-center text-base font-semibold">Token IDs</h2>
            <div role="group" aria-label="Token ID 列表" aria-busy={updating} tabIndex={0} className={resultClassName} dir="ltr">
              {preview ? <pre className={cn("whitespace-pre-wrap font-mono [overflow-wrap:anywhere]", updating && "opacity-50")}>[{preview.tokenIds.join(", ")}]</pre> : <p className="text-muted-foreground">{placeholder}</p>}
            </div>
          </section>
        </div>
        {analysis?.truncated && <p className="text-xs text-muted-foreground">仅预览前 {format.format(analysis.tokenIds.length)} 个 Token，统计涵盖完整文本。</p>}
      </div>
    </section>
  );
}
