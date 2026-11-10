"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Search, SearchX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const subscribePlatform = () => () => {};
const getShortcut = () => /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";

export function ToolSearch({ open, onOpenChange }: {
  open: boolean;
  onOpenChange(open: boolean): void;
}) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const composing = useRef(false);
  const inputId = useId();
  const shortcutLabel = useSyncExternalStore(subscribePlatform, getShortcut, () => "Ctrl/⌘ K");

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.isComposing || composing.current || event.keyCode === 229) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(true);
        input.current?.focus();
        input.current?.select();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [onOpenChange]);

  function clearQuery() {
    setQuery("");
    input.current?.focus();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        const event = details.event as KeyboardEvent;
        if (details.reason === "escape-key" && (composing.current || event.isComposing || event.keyCode === 229)) {
          details.cancel();
          return;
        }
        onOpenChange(next);
      }}
      onOpenChangeComplete={(next) => {
        if (!next) {
          setQuery("");
          composing.current = false;
        }
      }}
    >
      <DialogTrigger
        ref={trigger}
        aria-label="搜索工具"
        className="tool-search flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-md border bg-input/20 px-0 min-[75rem]:w-[180px] min-[75rem]:justify-normal min-[75rem]:px-3 min-[90rem]:w-[clamp(210px,18vw,260px)] text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <span className="hidden min-w-0 flex-1 truncate text-left min-[75rem]:block">搜索工具…</span>
        <kbd className="hidden shrink-0 rounded border bg-card px-1 text-[10px] min-[75rem]:block">{shortcutLabel}</kbd>
      </DialogTrigger>
      <DialogContent
        initialFocus={input}
        finalFocus={trigger}
        showCloseButton={false}
        className="search-dialog [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-solid [&_a:focus-visible]:outline-foreground [&_a:focus-visible]:-outline-offset-2 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-solid [&_button:focus-visible]:outline-foreground [&_button:focus-visible]:-outline-offset-2 [&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-solid [&_input:focus-visible]:outline-foreground [&_input:focus-visible]:-outline-offset-2 [&_input:focus-visible]:[box-shadow:none] top-[min(12dvh,96px)] flex max-h-[min(600px,calc(88dvh-24px))] -translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <div className="flex shrink-0 items-center justify-between px-4 pt-3 pb-2">
          <DialogTitle>搜索工具</DialogTitle>
          <DialogDescription className="sr-only">输入关键词，按 Esc 关闭搜索。</DialogDescription>
          <DialogClose render={<Button variant="ghost" size="icon-sm" aria-label="关闭搜索" />}>
            <X className="size-4" aria-hidden="true" />
          </DialogClose>
        </div>
        <div className="relative mx-3 mb-3 shrink-0">
          <label htmlFor={inputId} className="sr-only">搜索工具</label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id={inputId}
            ref={input}
            role="searchbox"
            autoComplete="off"
            name="tool-search"
            spellCheck={false}
            value={query}
            placeholder="搜索工具…"
            className="h-10 pr-10 pl-9 text-sm md:text-sm"
            onChange={(event) => setQuery(event.target.value)}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={() => { composing.current = false; }}
          />
          {query && <button type="button" aria-label="清空关键词" className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-foreground" onClick={clearQuery}><X className="size-3.5" aria-hidden="true" /></button>}
        </div>
        <div className="min-h-0 overflow-y-auto border-t px-6 py-6 text-center">
          <SearchX className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden="true" />
          <p role="status" className="text-sm">暂无工具</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <Button variant="outline" onClick={clearQuery}>清空搜索</Button>
            <Button variant="ghost" nativeButton={false} render={<Link href="/" onClick={() => onOpenChange(false)} />}>浏览全部工具</Button>
          </div>
        </div>
        <div className="shrink-0 border-t px-4 py-2.5 text-right text-[11px] text-muted-foreground">
          Esc 关闭
        </div>
      </DialogContent>
    </Dialog>
  );
}
