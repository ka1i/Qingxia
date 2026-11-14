"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Search, SearchX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getCategory, getQuickOpenTools, searchTools } from "@/lib/toolbox-data";
import { useToolboxPreferences } from "./preferences-provider";
import { ToolIcon } from "./tool-icon";

const subscribePlatform = () => () => {};
const getShortcut = () => /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";

export function ToolSearch({ open, onOpenChange }: {
  open: boolean;
  onOpenChange(open: boolean): void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const composing = useRef(false);
  const keyboardSelection = useRef(true);
  const shortcutLabel = useSyncExternalStore(subscribePlatform, getShortcut, () => "Ctrl/⌘ K");
  const router = useRouter();
  const listId = useId();
  const { recent, favorites } = useToolboxPreferences();
  const hasQuery = Boolean(query.trim());
  const results = hasQuery ? searchTools(query) : getQuickOpenTools(recent, favorites);
  const activeIndex = Math.min(selected, Math.max(0, results.length - 1));
  const activeToolId = results[activeIndex]?.id;

  useEffect(() => {
    if (!open || !keyboardSelection.current || !activeToolId) return;
    const scroller = list.current;
    const option = document.getElementById(`${listId}-${activeToolId}`);
    if (!scroller || !option) return;
    // Layout coordinates stay stable while the Dialog's opening transform animates.
    const top = option.offsetTop;
    const bottom = top + option.offsetHeight;
    if (top < scroller.scrollTop) scroller.scrollTop = top;
    else if (bottom > scroller.scrollTop + scroller.clientHeight)
      scroller.scrollTop = bottom - scroller.clientHeight;
  }, [open, activeToolId, listId]);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.isComposing || composing.current || event.keyCode === 229) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        keyboardSelection.current = true;
        onOpenChange(true);
        input.current?.focus();
        input.current?.select();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [onOpenChange]);

  function clearQuery() {
    keyboardSelection.current = true;
    setQuery("");
    setSelected(0);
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
          setSelected(0);
          composing.current = false;
          keyboardSelection.current = true;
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
          <DialogDescription className="sr-only">搜索名称、分类或功能，使用方向键选择，Enter 打开，Esc 关闭。</DialogDescription>
          <DialogClose render={<Button variant="ghost" size="icon-sm" aria-label="关闭搜索" />}>
            <X className="size-4" aria-hidden="true" />
          </DialogClose>
        </div>
        <div className="relative mx-3 mb-3 shrink-0">
          <label htmlFor={`${listId}-input`} className="sr-only">搜索工具</label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            id={`${listId}-input`}
            ref={input}
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-activedescendant={open && activeToolId ? `${listId}-${activeToolId}` : undefined}
            autoComplete="off"
            name="tool-search"
            spellCheck={false}
            value={query}
            placeholder="搜索名称、分类或功能…"
            className="h-10 pr-10 pl-9 text-sm md:text-sm"
            onChange={(event) => {
              keyboardSelection.current = true;
              setQuery(event.target.value);
              setSelected(0);
            }}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={() => { composing.current = false; }}
            onKeyDown={(event) => {
              if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                keyboardSelection.current = true;
                event.preventDefault();
                setSelected(results.length ? (activeIndex + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length : 0);
              }
              if (event.key === "Enter" && results[activeIndex]) {
                event.preventDefault();
                onOpenChange(false);
                router.push(`/tools/${results[activeIndex].id}`);
              }
            }}
          />
          {query && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="清空关键词"
              className="absolute top-1/2 right-1 size-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={clearQuery}
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
        <div className="flex shrink-0 justify-between border-y px-4 py-2 text-xs text-muted-foreground">
          <span>{hasQuery ? "匹配的工具" : "快速打开"}</span>
          <span role="status">{hasQuery ? `${results.length} 个匹配` : `${results.length} 个建议`}</span>
        </div>
        <ul ref={list} id={listId} role="listbox" aria-label="工具搜索结果" className="relative min-h-0 overflow-y-auto overscroll-contain p-1.5">
          {results.map((tool, index) => (
            <li key={tool.id} role="presentation">
              <Link
                id={`${listId}-${tool.id}`}
                href={`/tools/${tool.id}`}
                role="option"
                aria-selected={activeIndex === index}
                tabIndex={-1}
                className={`search-option flex items-center gap-3 rounded-md px-3 py-2.5 ${activeIndex === index ? "bg-accent" : "hover:bg-accent/60"}`}
                onMouseEnter={() => { keyboardSelection.current = false; setSelected(index); }}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onOpenChange(false)}
              >
                <ToolIcon name={tool.icon} className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{tool.name}</span>
                  <span className={`mt-0.5 block truncate text-xs ${activeIndex === index ? "text-foreground" : "text-muted-foreground"}`}>
                    {!hasQuery && recent.includes(tool.id) ? "最近访问" : !hasQuery && favorites.includes(tool.id) ? "已收藏" : getCategory(tool.categoryId)?.name} · {tool.description}
                  </span>
                </span>
                <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
        {!results.length && (
          <div className="min-h-0 overflow-y-auto px-6 py-6 text-center">
            <SearchX className="mx-auto mb-3 size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm">没有找到匹配的工具</p>
            <p className="mt-2 text-xs text-muted-foreground">试试工具名称、分类或相关功能。</p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <Button variant="outline" onClick={clearQuery}>清空搜索</Button>
              <Button variant="ghost" nativeButton={false} render={<Link href="/" onClick={() => onOpenChange(false)} />}>浏览全部工具</Button>
            </div>
          </div>
        )}
        <div className="flex shrink-0 justify-between border-t px-4 py-2.5 text-[11px] text-muted-foreground">
          <span>↑ ↓ 选择 · Enter 打开</span><span>Esc 关闭</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
