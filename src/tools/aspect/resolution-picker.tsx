import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import type { Dimensions } from "./calculator";
import { findResolutionPreset, referencesForRatio, resolutionPresetsForOrientation, type ResolutionReference } from "./references";

export function ResolutionPicker({ target, targetLabel, source, onApply }: {
  target?: Dimensions;
  targetLabel: string;
  source?: Dimensions;
  onApply: (reference: ResolutionReference) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = source ? findResolutionPreset(source) : undefined;
  const orientationSource = target ?? source;
  const orientation = orientationSource && orientationSource.width < orientationSource.height ? "portrait" : "landscape";
  const [view, setView] = useState<"current" | "all">("current");
  const rows = view === "all" ? resolutionPresetsForOrientation(orientation) : target ? referencesForRatio(target) : [];
  const calculated = rows.some(row => row.kind === "calculated");

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="block text-sm font-medium">分辨率</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<Button variant="outline" className="h-auto min-h-12 w-full justify-between gap-2 border-muted-foreground/80 bg-background px-3 py-1 text-base whitespace-normal focus-visible:border-foreground focus-visible:ring-foreground/30 dark:bg-background" />} aria-label="选择分辨率预设">
          <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 text-left [overflow-wrap:anywhere]">
            <span>{current ? `${current.name}${current.dimensions.width < current.dimensions.height ? " · 竖屏" : ""}` : "自定义"}</span>
          </span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
        </PopoverTrigger>
        <PopoverContent align="start" className="@container max-h-[var(--available-height)] w-[min(28rem,calc(100vw-2rem))] gap-3 overflow-y-auto p-3">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <PopoverTitle>选择分辨率</PopoverTitle>
            <RadioGroup aria-label="分辨率参考范围" value={view} onValueChange={value => setView(value === "all" ? "all" : "current")} className="flex w-fit max-w-full flex-wrap gap-x-4 gap-y-1">
              {([["current", "当前比例"], ["all", "全部规格"]] as const).map(([value, label]) => <label key={value} className="flex min-h-9 cursor-pointer items-center gap-2 text-sm">
                <RadioGroupItem value={value} className="data-unchecked:border-muted-foreground/80" />{label}
              </label>)}
            </RadioGroup>
          </div>
          {rows.length ? <div role="group" aria-label="分辨率选项" className="space-y-1">
            {rows.map(reference => {
              const { dimensions } = reference;
              const selected = source?.width === dimensions.width && source?.height === dimensions.height;
              const label = reference.kind === "preset" ? `应用 ${reference.name}` : `应用推算尺寸 ${dimensions.width} × ${dimensions.height}`;
              return <Button key={`${dimensions.width}x${dimensions.height}`} variant={selected ? "secondary" : "ghost"} className="h-auto min-h-10 w-full min-w-0 flex-wrap justify-between gap-x-4 gap-y-1 px-3 py-2 text-left text-sm whitespace-normal" aria-label={label} aria-pressed={selected} onClick={() => { onApply(reference); setOpen(false); }}>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="min-w-0 [overflow-wrap:anywhere]">{reference.kind === "preset" ? reference.name : "推算"}</span>
                  {selected && <Check aria-hidden="true" className="size-3.5 shrink-0" />}
                </span>
                <span className="block font-normal text-muted-foreground tabular-nums [overflow-wrap:anywhere]">{reference.rounded ? "≈ " : ""}<span className="inline-block max-w-full align-bottom">{dimensions.width}</span>{" × "}<span className="inline-block max-w-full align-bottom">{dimensions.height}</span></span>
              </Button>;
            })}
          </div> : <p role="status" className="text-sm text-muted-foreground">
            {target ? "当前比例下，常用尺寸超出精确计算范围。可切换查看全部规格。" : "请补全有效比例，或查看全部规格。"}
          </p>}
          {view === "current" && calculated && <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">按 {targetLabel} 推算，≈ 表示像素取整</p>}
        </PopoverContent>
      </Popover>
    </div>
  );
}
