"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronDown, Image as ImageIcon, Search, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { filterTopics, getTopicTags, type PromptSort } from "./library";
import { promptTopics, type PromptTopic } from "./prompts";
import { TagFilter } from "./tag-filter";
import { PromptEntry } from "./prompt-entry";

export default function PromptLibraryTool() {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<PromptTopic["kind"]>("图片");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sort, setSort] = useState<PromptSort>("newest");
  const inputRef = useRef<HTMLInputElement>(null);
  const matches = filterTopics(promptTopics, { kind, query, tags: selectedTags, sort });
  const tags = useMemo(() => getTopicTags(promptTopics, kind), [kind]);
  const sortLabel = sort === "newest" ? "最新" : "最早";

  function clearSearch() {
    setQuery("");
    inputRef.current?.focus();
  }

  return (
    <section aria-label="提示词库工作区" className="min-w-0">
      <div className="space-y-4">
        <ToggleGroup
          aria-label="提示词类型"
          multiple={false}
          value={[kind]}
          onValueChange={values => {
            const next = values[0];
            if ((next === "图片" || next === "视频") && next !== kind) {
              setKind(next);
              setSelectedTags([]);
            }
          }}
          spacing={1}
          className="max-w-full flex-wrap rounded-lg border bg-card p-1"
        >
          {(["图片", "视频"] as const).map(value => (
            <ToggleGroupItem
              key={value}
              value={value}
              aria-label={`${value}提示词`}
              className="h-auto min-h-8 max-w-full gap-2 px-3 py-1.5 text-sm whitespace-normal text-muted-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:shadow-sm aria-pressed:hover:bg-foreground pointer-coarse:min-h-11"
            >
              {value === "图片" ? <ImageIcon aria-hidden="true" /> : <Video aria-hidden="true" />}
              <span className="min-w-0">{value}提示词</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-0 flex-1 basis-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              ref={inputRef}
              type="search"
              aria-label="搜索提示词"
              placeholder="搜索主题、方案、模型或标签…"
              value={query}
              onChange={event => setQuery(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="h-10 border-border bg-card pr-12 pl-10 text-base shadow-xs md:text-sm dark:bg-card pointer-coarse:min-h-11 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-1/2 right-1 size-8 -translate-y-1/2 pointer-coarse:size-10"
                aria-label="清空搜索"
                onClick={clearSearch}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" aria-label={`提示词排序：${sortLabel}`} className="h-10 w-38 max-w-full justify-between bg-card text-sm pointer-coarse:min-h-11" />}>
              {sortLabel}<ChevronDown aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={6} className="min-w-32 max-w-[calc(100vw-1rem)]">
              <DropdownMenuRadioGroup value={sort} onValueChange={value => {
                if (value === "newest" || value === "oldest") setSort(value);
              }}>
                <DropdownMenuRadioItem value="newest" closeOnClick>最新</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="oldest" closeOnClick>最早</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <TagFilter key={kind} tags={tags} selected={selectedTags} onChange={setSelectedTags} />
      </div>
      <p aria-label="提示词数量" aria-live="polite" aria-atomic="true" className="mt-6 border-b pb-3 text-xs leading-5 text-muted-foreground">{matches.length} 个主题 · {matches.reduce((count, match) => count + match.variants.length, 0)} 个提示词</p>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {matches.map(match => <PromptEntry key={match.topic.id} match={match} filtered={query.trim().length > 0 || selectedTags.length > 0} />)}
      </div>
      {matches.length === 0 && <p role="status" className="py-8 text-sm text-muted-foreground">没有找到匹配的提示词，试试其他关键词或标签。</p>}
    </section>
  );
}
