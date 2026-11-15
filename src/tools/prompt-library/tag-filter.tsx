"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

const chipClassName = "h-auto min-h-8 max-w-full rounded-full px-3 py-1 text-xs whitespace-normal [overflow-wrap:anywhere] aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground pointer-coarse:min-h-11";
const expandClassName = "h-auto min-h-8 shrink-0 gap-1 px-1 py-1 text-xs pointer-coarse:min-h-11";

function TagChip({ tag, pressed, onToggle }: {
  tag: string | null;
  pressed: boolean;
  onToggle: (tag: string | null) => void;
}) {
  return (
    <Button
      variant="outline"
      aria-label={tag === null ? "全部标签" : `筛选标签：${tag}`}
      aria-pressed={pressed}
      onClick={() => onToggle(tag)}
      className={chipClassName}
    >{tag ?? "全部"}</Button>
  );
}

function SelectedCount({ count }: { count: number }) {
  return <span aria-hidden="true" className="min-w-4 rounded bg-muted px-1 text-[0.625rem] tabular-nums">{count}</span>;
}

export function TagFilter({ tags, selected, onChange }: {
  tags: readonly string[];
  selected: readonly string[];
  onChange: (tags: string[]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [sizes, setSizes] = useState({ width: 0, gap: 0, more: 0, chips: [] as number[] });
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<{ tag: string | null } | null>(null);
  const contentId = useId();
  const selectionId = useId();
  const options = useMemo(() => [null, ...tags], [tags]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const measurement = measureRef.current;
    if (!container || !measurement) return;
    const chips = [...measurement.querySelectorAll<HTMLElement>("[data-measure-chip]")];
    const more = measurement.querySelector<HTMLElement>("[data-measure-more]")!;
    let previous: typeof sizes | undefined;
    const measure = () => {
      const next = {
        width: container.getBoundingClientRect().width,
        gap: parseFloat(getComputedStyle(measurement).columnGap),
        more: more.getBoundingClientRect().width,
        chips: chips.map(chip => chip.getBoundingClientRect().width),
      };
      if (previous && previous.width === next.width && previous.gap === next.gap && previous.more === next.more &&
        previous.chips.length === next.chips.length && previous.chips.every((width, i) => width === next.chips[i])) return;
      const active = container.ownerDocument.activeElement;
      if (active && container.contains(active)) {
        const tag = options.find(tag => active.getAttribute("aria-label") === (tag === null ? "全部标签" : `筛选标签：${tag}`));
        if (tag !== undefined) pendingFocus.current = { tag };
      }
      previous = next;
      setSizes(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    [container, more, ...chips].forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [options, selected.length]);

  const widths = new Map(options.map((tag, i) => [tag, sizes.chips[i] ?? 0]));
  function fittingCount(items: readonly (string | null)[], available: number) {
    let used = 0;
    let count = 0;
    for (const tag of items) {
      const next = (widths.get(tag) ?? 0) + (count > 0 ? sizes.gap : 0);
      if (used + next > available) break;
      used += next;
      count += 1;
    }
    return count;
  }

  // Default rows depend only on available space, so selection cannot move them.
  const firstCount = fittingCount(options, sizes.width);
  const firstRow = options.slice(0, firstCount);
  const remaining = options.slice(firstCount);
  const defaultSecond = remaining.slice(0, fittingCount(remaining, sizes.width / 2));
  const overflow = remaining.slice(defaultSecond.length);
  const hasMore = overflow.length > 0;
  const added = selected.filter(tag => overflow.includes(tag));
  const defaultWidth = defaultSecond.reduce((sum, tag) => sum + (widths.get(tag) ?? 0), 0) +
    Math.max(0, defaultSecond.length - 1) * sizes.gap;
  const addedWidth = sizes.width - defaultWidth - (hasMore ? sizes.more + sizes.gap : 0) -
    (defaultSecond.length > 0 ? sizes.gap : 0);
  const addedCount = Math.max(added.length > 0 && addedWidth > 0 ? 1 : 0, fittingCount(added, addedWidth));
  const visibleAdded = added.slice(0, addedCount);
  const hiddenSelectedCount = added.length - visibleAdded.length;
  const expandedTags = overflow.filter(tag => tag === null || !visibleAdded.includes(tag));

  // Moving a chip between rows remounts its button; retain keyboard focus.
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    const tag = pendingFocus.current.tag;
    const label = tag === null ? "全部标签" : `筛选标签：${tag}`;
    const button = [...(containerRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])]
      .find(node => node.getAttribute("aria-label") === label);
    (button ?? moreRef.current)?.focus();
    pendingFocus.current = null;
  });

  function toggleTag(tag: string | null) {
    pendingFocus.current = { tag };
    onChange(tag === null ? [] : selected.includes(tag) ? selected.filter(value => value !== tag) : [...selected, tag]);
  }

  function renderChip(tag: string | null) {
    return (
      <TagChip
        key={tag ?? "all-tags"}
        tag={tag}
        pressed={tag === null ? selected.length === 0 : selected.includes(tag)}
        onToggle={toggleTag}
      />
    );
  }

  return (
    <div role="group" aria-label="标签筛选" className="@container flex items-start gap-2">
      <span className="flex min-h-8 shrink-0 items-center text-sm text-muted-foreground @max-xs:hidden pointer-coarse:min-h-11">标签：</span>
      <div ref={containerRef} className="relative flex min-w-0 flex-1 flex-col gap-2">
        <div ref={measureRef} aria-hidden="true" inert className="pointer-events-none invisible absolute inset-x-0 top-0 flex h-0 flex-wrap items-start gap-2 overflow-hidden">
          {options.map(tag => <span key={tag ?? "all-tags"} data-measure-chip className={buttonVariants({ variant: "outline", className: chipClassName })}>{tag ?? "全部"}</span>)}
          {/* Reserve the total selection count so the hidden count cannot change its own available space. */}
          <span data-measure-more className={buttonVariants({ variant: "ghost", className: expandClassName })}>更多{selected.length > 0 && <SelectedCount count={selected.length} />}<ChevronDown aria-hidden="true" /></span>
        </div>
        <div className="flex items-start gap-2">{firstRow.map(renderChip)}</div>
        {(defaultSecond.length > 0 || hasMore) && (
          <div className="flex items-start gap-2">
            <div className="flex min-w-0 flex-1 items-start gap-2">
              {defaultSecond.map(renderChip)}
              <div className="flex min-w-0 flex-1 flex-wrap items-start gap-2">{visibleAdded.map(renderChip)}</div>
            </div>
            {hasMore && (
              <Button ref={moreRef} variant="ghost" className={expandClassName} aria-label={expanded ? "收起标签" : "更多标签"} aria-describedby={!expanded && hiddenSelectedCount > 0 ? selectionId : undefined} aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpanded(value => !value)}>
                {expanded ? "收起" : "更多"}{!expanded && hiddenSelectedCount > 0 && <SelectedCount count={hiddenSelectedCount} />}{expanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
              </Button>
            )}
          </div>
        )}
        {!expanded && hiddenSelectedCount > 0 && <span id={selectionId} className="sr-only">另有 {hiddenSelectedCount} 个已选标签，展开查看</span>}
        <div id={contentId} hidden={!expanded} className="flex flex-wrap items-start gap-2">
          {expanded && expandedTags.map(renderChip)}
        </div>
      </div>
    </div>
  );
}
