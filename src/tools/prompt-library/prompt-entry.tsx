"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { splitTemplateText } from "./content";
import { summarizeTopic, type TopicMatch } from "./library";
import type { GenerationMode, PromptVariant } from "./prompts";

type CopyState = "idle" | "pending" | "done" | "failed";

const generationModeStyles = {
  "文生图": "bg-accent text-accent-foreground",
  "图生图": "bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  "文生视频": "bg-violet-50 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
  "图生视频": "bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
} satisfies Record<GenerationMode, string>;

function GenerationModeBadge({ mode }: { mode: GenerationMode }) {
  return <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs leading-5 font-medium ${generationModeStyles[mode]}`}>{mode}</span>;
}

function RecommendationBadge({ label }: { label: string }) {
  return <span title={label === "通用" ? undefined : "推荐模型"} className="max-w-full rounded-md bg-muted px-2 py-0.5 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">{label !== "通用" && <span className="sr-only">推荐模型：</span>}<span>{label}</span></span>;
}

function PromptBody({ variant }: { variant: PromptVariant }) {
  return (
    <div role="group" aria-label={`${variant.title}提示词`} className="space-y-3 text-[0.9375rem] leading-7 [overflow-wrap:anywhere]">
      {variant.text.split(/\n\s*\n/gu).map((paragraph, i) => (
        <p key={i} className="whitespace-pre-wrap">
          {splitTemplateText(paragraph).map((part, j) => part.type === "text" ? part.text : (
            <code key={j} className="rounded bg-accent px-1 py-0.5 font-sans text-[0.9375em] text-accent-foreground">[{part.name}]</code>
          ))}
        </p>
      ))}
    </div>
  );
}

export function PromptEntry({ match, filtered }: { match: TopicMatch; filtered: boolean }) {
  const { topic, variants: matchedVariants } = match;
  const summary = summarizeTopic(topic);
  const [selectedId, setSelectedId] = useState(matchedVariants[0]?.id ?? topic.variants[0].id);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const revision = useRef(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const variant = topic.variants.find(item => item.id === selectedId) ?? topic.variants[0];
  const titleId = `topic-${topic.id}`;

  useEffect(() => () => { revision.current += 1; }, []);

  function selectVariant(id: string) {
    if (!topic.variants.some(item => item.id === id)) return;
    revision.current += 1;
    setCopyState("idle");
    setSelectedId(id);
    bodyRef.current?.scrollTo({ top: 0 });
  }

  async function copy() {
    const copyingRevision = ++revision.current;
    setCopyState("pending");
    try {
      await navigator.clipboard.writeText(variant.text);
      if (revision.current === copyingRevision) setCopyState("done");
    } catch {
      if (revision.current === copyingRevision) setCopyState("failed");
    }
  }

  return (
    <Dialog onOpenChange={open => {
      if (open) selectVariant(matchedVariants[0]?.id ?? topic.variants[0].id);
      else { revision.current += 1; setCopyState("idle"); }
    }}>
      <Card role="article" aria-labelledby={titleId} className="group/entry relative h-full min-w-0 gap-3 overflow-visible rounded-xl border border-border p-4 ring-0 transition-colors hover:border-primary/50 focus-within:border-ring">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h2 id={titleId} aria-label={topic.title} className="min-w-0 text-base leading-6 font-semibold [overflow-wrap:anywhere]">
              <DialogTrigger ref={triggerRef} aria-label={`查看${topic.title}提示词`} className="text-left outline-none transition-colors after:absolute after:inset-0 after:cursor-pointer after:rounded-xl group-hover/entry:text-primary focus-visible:after:outline-2 focus-visible:after:outline-ring">
                {topic.title}
              </DialogTrigger>
            </h2>
            <span className="text-sm leading-6 text-muted-foreground tabular-nums" title={`${summary.count} 个提示词`}>{summary.count}<span className="sr-only"> 个提示词</span></span>
            <div className="flex flex-wrap gap-1.5">
              {summary.modes.map(mode => <GenerationModeBadge key={mode} mode={mode} />)}
            </div>
          </div>
          <ChevronRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted-foreground transition-colors group-hover/entry:text-primary" />
        </div>
        <p className="line-clamp-2 min-h-12 text-sm leading-6 text-foreground/85">{topic.description}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          {summary.modelLabels.map(label => <RecommendationBadge key={label} label={label} />)}
        </div>
        {filtered && <p className="line-clamp-2 text-xs leading-5 text-primary" title={matchedVariants.map(item => item.title).join("、")}>匹配：{matchedVariants.map(item => item.title).join("、")}</p>}
        <ul aria-label="标签" className="mt-auto flex flex-wrap gap-1.5">
          {topic.tags.map(tag => <li key={tag} className="rounded-md border border-border px-2 py-0.5 text-xs leading-5 text-muted-foreground">{tag}</li>)}
        </ul>
      </Card>
      <DialogContent showCloseButton={false} initialFocus={closeRef} finalFocus={triggerRef} className="flex max-h-[calc(100dvh-3rem)] w-[calc(100%-2rem)] max-w-none flex-col gap-0 overflow-hidden p-0 max-sm:h-[calc(100dvh-1rem)] max-sm:max-h-[calc(100dvh-1rem)] max-sm:w-[calc(100%-1rem)] sm:max-w-3xl">
        <DialogHeader className="shrink-0 gap-2 border-b px-5 py-4">
          <DialogTitle className="pr-10 text-lg leading-7 font-semibold [overflow-wrap:anywhere]">{topic.title}</DialogTitle>
          <DialogDescription className="pr-6 text-sm leading-6">{topic.description}</DialogDescription>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" aria-label={`选择提示词方案：${variant.title}`} className="mt-1 h-auto min-h-10 w-full justify-between gap-3 bg-card px-3 py-2 text-left text-sm whitespace-normal pointer-coarse:min-h-11" />}>
              <span className="min-w-0 [overflow-wrap:anywhere]">{variant.title}</span>
              <span className="ml-auto shrink-0 text-xs text-muted-foreground">{topic.variants.findIndex(item => item.id === variant.id) + 1} / {summary.count}</span>
              <ChevronDown aria-hidden="true" className="shrink-0" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" sideOffset={6} className="w-[var(--anchor-width)] max-w-[calc(100vw-2rem)]">
              <DropdownMenuRadioGroup value={variant.id} onValueChange={selectVariant}>
                {topic.variants.map(item => <DropdownMenuRadioItem key={item.id} value={item.id} closeOnClick className="min-h-10 whitespace-normal [overflow-wrap:anywhere] pointer-coarse:min-h-11">{item.title}</DropdownMenuRadioItem>)}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </DialogHeader>
        <div ref={bodyRef} role="region" aria-label="提示词详情内容" tabIndex={0} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
          <div className="flex flex-wrap items-center gap-1.5">
            <GenerationModeBadge mode={variant.generationMode} />
            {variant.recommendation.kind === "general" ? <RecommendationBadge label="通用" /> : variant.recommendation.models.map(model => <RecommendationBadge key={model} label={model} />)}
          </div>
          <p className="text-sm leading-6 text-muted-foreground">{variant.description}</p>
          <PromptBody key={variant.id} variant={variant} />
          <ul aria-label="方案标签" className="flex flex-wrap gap-1.5">
            {variant.tags.map(tag => <li key={tag} className="rounded-md border px-2 py-0.5 text-xs leading-5 text-muted-foreground">{tag}</li>)}
          </ul>
        </div>
        <DialogFooter className="shrink-0 flex-col items-stretch gap-2 border-t px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p role="status" className={copyState === "failed" ? "text-sm text-destructive" : "sr-only"}>
            {copyState === "failed" ? "复制失败，请重试，或手动选择并复制提示词。" : copyState === "done" ? "已复制当前提示词" : ""}
          </p>
          <Button className="ml-auto h-10 gap-2 max-sm:w-full pointer-coarse:min-h-11" disabled={copyState === "pending"} onClick={copy}>
            {copyState === "done" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copyState === "done" ? "已复制" : copyState === "pending" ? "复制中…" : "复制提示词"}
          </Button>
        </DialogFooter>
        <DialogClose ref={closeRef} render={<Button variant="ghost" size="icon" aria-label="关闭提示词详情" className="absolute top-3 right-3 pointer-coarse:size-11" />}><X aria-hidden="true" /></DialogClose>
      </DialogContent>
    </Dialog>
  );
}
