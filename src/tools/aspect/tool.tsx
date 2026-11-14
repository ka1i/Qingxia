"use client";

import { useEffect, useId, useReducer, useRef, useState, type ReactNode, type Ref } from "react";
import { ArrowLeftRight, Check, CodeXml, Copy, LockKeyhole, RotateCcw, UnlockKeyhole, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Combobox, ComboboxInput, ComboboxTrigger, ComboboxContent, ComboboxList, ComboboxItem } from "@/components/ui/combobox";
import { InputGroupAddon, InputGroupButton } from "@/components/ui/input-group";
import { inspectDimensions, parseRatio, parseScale, ratioDeviationPercent, scaleDimensions, type Dimensions } from "./calculator";
import { initialWorkbench, updateWorkbench, type Calculation } from "./state";
import { ResolutionPreview } from "./preview";
import { ResolutionPicker } from "./resolution-picker";
import type { ResolutionReference } from "./references";

const numberFormat = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 6 });
const deviationFormat = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 4 });
const inputClassName = "h-12 border-muted-foreground/80 bg-background px-3 text-base tabular-nums focus-visible:border-foreground focus-visible:ring-foreground/30 md:text-base dark:bg-background";
const ratios = [
  ["16", "9", "视频 / 屏幕"], ["9", "16", "竖屏视频"],
  ["4", "3", "传统屏幕"], ["3", "2", "摄影"],
  ["1", "1", "正方形"], ["4", "5", "社交图片"],
  ["21", "9", "超宽屏"], ["2.39", "1", "电影画幅"],
];
function fieldError<T, Field extends string>(result: Calculation<T, Field>, field: Field) {
  return result.status === "field-error" && result.field === field ? result.message : undefined;
}

function formatMegapixels(value: string) {
  const [whole, fraction] = value.split(".");
  return `${numberFormat.format(BigInt(whole))}${fraction ? `.${fraction}` : ""}`;
}

function NumberField({ label, value, onChange, decimal = false, error, inputRef, hideLabel = false, unit }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  decimal?: boolean;
  error?: string;
  inputRef?: Ref<HTMLInputElement>;
  hideLabel?: boolean;
  unit?: string;
}) {
  const id = useId();
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={hideLabel ? "sr-only" : "mb-2 block text-sm font-medium"}>{label}</label>
      <div className="relative">
        <Input
          ref={inputRef}
          id={id}
          type="text"
          inputMode={decimal ? "decimal" : "numeric"}
          value={value}
          onChange={event => onChange(event.target.value)}
          aria-label={unit ? `${label}（${unit}）` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          spellCheck={false}
          autoComplete="off"
          className={unit ? `${inputClassName} pr-9 text-xl font-medium md:text-xl` : inputClassName}
        />
        {unit && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">{unit}</span>}
      </div>
      {error && <p id={errorId} role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}

function CopyResult({ text, label, caption, appearance = "ghost", icon: Icon = Copy }: {
  text?: string;
  label: string;
  caption?: string;
  appearance?: "primary" | "outline" | "ghost";
  icon?: LucideIcon;
}) {
  const [status, setStatus] = useState<"idle" | "pending" | "done" | "failed">("idle");
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function copy() {
    if (!text || status === "pending") return;
    setStatus("pending");
    try {
      await navigator.clipboard.writeText(text);
      if (mounted.current) setStatus("done");
    } catch {
      if (mounted.current) setStatus("failed");
    }
  }

  return (
    <div className="min-w-0">
      <Button variant={appearance === "ghost" ? "ghost" : "outline"} size="sm" className={`${appearance === "ghost" ? "h-8 text-sm" : "h-auto min-h-[33px] gap-1.5 px-3 py-1.5 text-xs font-medium pointer-coarse:min-h-11"} ${appearance === "primary" ? "border-primary/25 bg-primary/5 text-primary hover:border-primary/40 hover:bg-primary/10 dark:bg-primary/5 dark:hover:bg-primary/10" : appearance === "outline" ? "bg-background text-muted-foreground hover:border-primary/40 hover:bg-secondary hover:text-secondary-foreground dark:bg-background dark:hover:bg-secondary" : ""}`} aria-label={`${status === "done" ? "已复制" : "复制"}${label}`} title={caption === "" ? `复制${label}` : undefined} disabled={!text || status === "pending"} onClick={copy}>
        {status === "done" ? <Check aria-hidden="true" className={appearance === "ghost" ? undefined : "size-3.5"} /> : <Icon aria-hidden="true" className={appearance === "ghost" ? undefined : "size-3.5"} />}
        {caption === "" ? null : status === "done" ? "已复制" : status === "pending" ? "复制中…" : caption ?? `复制${label}`}
      </Button>
      <p role="status" className="sr-only">{status === "done" ? `已复制${label}` : status === "pending" ? `正在复制${label}` : ""}</p>
      {status === "failed" && <p role="alert" className="mt-1 text-sm text-destructive">复制失败，请选择结果手动复制。</p>}
    </div>
  );
}

type ScalingCalculation = Calculation<ReturnType<typeof scaleDimensions>, "factor">;

function calculateScaling(source: Dimensions | undefined, factor: string): ScalingCalculation {
  if (!source || !factor.trim()) return { status: "pending" };
  try { parseScale(factor); } catch (error) {
    return { status: "field-error", field: "factor", message: error instanceof Error ? error.message : "请输入有效数值。" };
  }
  try { return { status: "ready", value: scaleDimensions(source, factor) }; } catch (error) {
    return { status: "error", message: error instanceof Error ? error.message : "无法计算，请检查输入。" };
  }
}

function ScalingControls({ factor, onFactorChange, result, ratioControls }: {
  factor: string;
  onFactorChange: (factor: string) => void;
  result: ScalingCalculation;
  ratioControls: ReactNode;
}) {
  const id = useId();
  const error = fieldError(result, "factor");
  const presets = ["0.5", "1", "2", "3"];
  const selected = error ? null : presets.find(value => Number(value) === Number(factor)) ?? null;

  return (
    <section aria-label="比例与缩放" className="flex min-w-0 flex-col gap-3 border-b pb-4">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        {ratioControls}
        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
          <label htmlFor={id} className="text-base font-medium">缩放</label>
          <Combobox items={presets} filter={null} inputValue={factor} value={selected}
            onInputValueChange={(value, details) => {
              if (details.reason === "input-change" || details.reason === "input-clear") onFactorChange(value);
            }}
            onValueChange={value => { if (value !== null) onFactorChange(value); }}>
            <ComboboxInput id={id} aria-label="缩放倍数" inputMode="decimal" autoComplete="off" spellCheck={false} showTrigger={false}
              aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
              className="h-12 w-28 border-muted-foreground/80 bg-background dark:bg-background [&_input]:h-full [&_input]:min-w-0 [&_input]:pl-3 [&_input]:text-base [&_input]:tabular-nums [&_[data-slot=input-group-addon]:empty]:hidden">
              <InputGroupAddon align="inline-end" className="gap-0 pr-1 text-base">
                <span aria-hidden="true">×</span>
                <InputGroupButton size="icon-sm" variant="ghost" render={<ComboboxTrigger aria-label="选择缩放倍数" />} className="size-9 [&_svg]:size-4" />
              </InputGroupAddon>
            </ComboboxInput>
            <ComboboxContent className="min-w-28">
              <ComboboxList aria-label="常用倍数">
                {presets.map(value => <ComboboxItem key={value} value={value} className="min-h-10 pr-8 text-base tabular-nums data-selected:bg-secondary data-selected:font-medium data-selected:text-secondary-foreground pointer-coarse:min-h-11">{value}×</ComboboxItem>)}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}

export default function ResolutionTool() {
  const [state, dispatch] = useReducer(updateWorkbench, undefined, initialWorkbench);
  const [factor, setFactor] = useState("1");
  const titleId = useId();
  const resultsId = useId();
  const widthRef = useRef<HTMLInputElement>(null);
  const { draft, result } = state;
  const source = result.status === "ready" ? result.value.dimensions : undefined;
  const scalingResult = calculateScaling(source, factor);
  const scaled = scalingResult.status === "ready" ? scalingResult.value : undefined;
  const scaledText = scaled ? `${scaled.dimensions.width} × ${scaled.dimensions.height}` : undefined;
  const metrics = source ? inspectDimensions(source) : undefined;
  const ratio = metrics ? `${metrics.ratio.width}:${metrics.ratio.height}` : undefined;
  const text = source ? `${source.width} × ${source.height}` : undefined;
  // An unfinished custom ratio is editable; only complete valid ratios select a preset.
  let target: Dimensions | undefined;
  try { target = parseRatio(draft.ratioWidth, draft.ratioHeight); } catch { /* Invalid drafts are described at their field. */ }
  const deviation = source && target ? ratioDeviationPercent(source, target) : undefined;
  const deviationText = deviation === undefined ? "—" : deviation === 0 ? "无偏差" : deviation < 0.0001 ? "<0.0001%" : `${deviationFormat.format(deviation)}%`;

  function reset() {
    dispatch({ type: "reset" });
    setFactor("1");
    widthRef.current?.focus();
  }

  function applyReference(reference: ResolutionReference) {
    if (reference.kind === "preset") dispatch({ type: "resolution", dimensions: reference.dimensions });
    else dispatch({ type: "reference", known: reference.known });
  }

  return (
    <div className="space-y-7">
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-x-6">
        <section aria-labelledby={titleId} className="@container min-w-0 space-y-4">
          <h2 id={titleId} className="sr-only">尺寸与比例</h2>
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-medium">常用比例</h3>
              <Button variant="ghost" size="sm" className="h-7 text-sm" aria-label="重置尺寸与比例" onClick={reset}><RotateCcw aria-hidden="true" />重置</Button>
            </div>
            <div className="grid grid-cols-2 gap-2 @[14rem]:grid-cols-4" role="group" aria-label="常用比例">
              {ratios.map(([width, height, description]) => {
                const preset = parseRatio(width, height);
                const selected = target?.width === preset.width && target?.height === preset.height;
                const shapeWidth = Math.min(28, 16 * Number(width) / Number(height));
                const shapeHeight = Math.min(16, 28 * Number(height) / Number(width));
                return <Button key={`${width}:${height}`} variant="outline" className={`relative h-auto min-h-22 min-w-0 flex-col gap-1 px-1 py-2 text-sm tabular-nums ${selected ? "border-primary bg-secondary font-semibold text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground dark:bg-secondary" : "bg-transparent hover:border-primary/40 hover:bg-primary/5 hover:text-foreground dark:bg-transparent dark:hover:bg-primary/5"}`} aria-label={`应用比例 ${width}:${height}`} aria-pressed={selected} onClick={() => dispatch({ type: "ratio", width, height })}>
                  <svg aria-hidden="true" viewBox="0 0 32 20" className={`size-8 h-5 shrink-0 fill-none stroke-current ${selected ? "" : "text-muted-foreground"}`} strokeWidth="1.25"><rect x={(32 - shapeWidth) / 2} y={(20 - shapeHeight) / 2} width={shapeWidth} height={shapeHeight} rx="1.5" /></svg>
                  <span className="font-semibold">{width}:{height}</span>
                  <span className="text-[0.6875rem] leading-4 font-normal whitespace-normal text-muted-foreground">{description}</span>
                  {selected && <Check aria-hidden="true" className="absolute top-1.5 right-1.5 size-3" />}
                </Button>;
              })}
            </div>
          </div>
          <ScalingControls factor={factor} onFactorChange={setFactor} result={scalingResult} ratioControls={
            <div className="flex min-w-0 flex-1 basis-80 flex-wrap items-start gap-3">
              <span className="flex h-12 shrink-0 items-center text-base font-medium">分辨率比例</span>
              <div role="group" aria-label="自定义比例" className={`grid max-w-full min-w-0 flex-1 basis-48 grid-cols-[minmax(0,1fr)_2rem_minmax(0,1fr)] items-start ${state.locked ? "[&_input:not([aria-invalid=true])]:border-primary" : ""}`}>
                <NumberField label="比例宽" value={draft.ratioWidth} onChange={value => dispatch({ type: "input", field: "ratioWidth", value })} decimal hideLabel error={fieldError(result, "ratioWidth")} />
                <Tooltip>
                  <TooltipTrigger render={<Toggle aria-label={`锁定比例，${state.locked ? "比例已锁定" : "自由调整"}`} pressed={state.locked} disabled={result.status !== "ready"} onPressedChange={() => dispatch({ type: "lock" })} className={`h-12 w-8 shrink-0 bg-transparent p-0 hover:bg-transparent aria-pressed:bg-transparent data-[state=on]:bg-transparent [&_svg]:size-4 ${state.locked ? "text-primary hover:text-primary" : "text-muted-foreground hover:text-foreground"}`} />}>
                    {state.locked ? <LockKeyhole aria-hidden="true" /> : <UnlockKeyhole aria-hidden="true" />}
                  </TooltipTrigger>
                  <TooltipContent>{state.locked ? "比例已锁定，修改宽高时另一边按比例换算。点击解锁。" : "自由调整宽高。点击锁定当前比例。"}</TooltipContent>
                </Tooltip>
                <NumberField label="比例高" value={draft.ratioHeight} onChange={value => dispatch({ type: "input", field: "ratioHeight", value })} decimal hideLabel error={fieldError(result, "ratioHeight")} />
              </div>
            </div>
          } />
          <div className="grid items-start gap-3 @[28rem]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <ResolutionPicker target={target} targetLabel={`${draft.ratioWidth}:${draft.ratioHeight}`} source={source} onApply={applyReference} />
            <div className="grid grid-cols-1 items-start gap-2 @[14rem]:grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)]">
              <NumberField label="宽度" value={draft.width} onChange={value => dispatch({ type: "input", field: "width", value })} error={fieldError(result, "width")} inputRef={widthRef} unit="px" />
              <Button variant="ghost" size="icon" className="size-12 justify-self-center [&_svg]:size-5 @[14rem]:mt-7" aria-label="交换宽高" disabled={result.status !== "ready"} onClick={() => dispatch({ type: "swap" })}><ArrowLeftRight aria-hidden="true" /></Button>
              <NumberField label="高度" value={draft.height} onChange={value => dispatch({ type: "input", field: "height", value })} error={fieldError(result, "height")} unit="px" />
            </div>
          </div>
          <p role="status" className={result.status === "pending" ? "text-sm text-muted-foreground" : "sr-only"}>{result.status === "pending" ? "请补全尺寸或比例；预览保留上次有效结果。" : ""}</p>
          {result.status === "error" && <p role="alert" className="text-sm text-destructive">{result.message}</p>}
        </section>
        <ResolutionPreview dimensions={scaled?.dimensions} sourceDimensions={state.snapshot} stale={!scaled} target={scaled ? `${draft.ratioWidth}:${draft.ratioHeight}` : undefined} rounded={Boolean(result.status === "ready" && result.value.rounded || scaled?.rounded)} scalingInfo={
          <>
            {scaled && Number(factor) !== 1 && <span className="min-w-0 [overflow-wrap:anywhere]">· {factor}×（{state.snapshot.width} × {state.snapshot.height}）</span>}
            {scalingResult.status === "error" && <p role="alert" className="basis-full text-sm text-destructive">{scalingResult.message}</p>}
          </>
        } copyAction={scaled && Number(factor) !== 1 ? <CopyResult key={scaledText} text={scaledText} label="缩放结果" caption="" /> : undefined} />
      </div>
      <section aria-labelledby={resultsId} className="space-y-4 border-t pt-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id={resultsId} className="text-base font-medium">计算结果</h2>
          <div className="flex max-w-full flex-wrap gap-2">
            <CopyResult key={`size-${text ?? "empty"}`} text={text} label="尺寸" appearance="primary" />
            <CopyResult key={`ratio-${ratio ?? "empty"}`} text={ratio} label="比例" appearance="outline" />
            <CopyResult key={`css-${ratio ?? "empty"}`} text={metrics ? `aspect-ratio: ${metrics.ratio.width} / ${metrics.ratio.height};` : undefined} label="CSS" appearance="outline" icon={CodeXml} />
          </div>
        </div>
        <dl className="flex flex-wrap gap-x-8 gap-y-4 text-sm">
          {[
            ["分辨率（px）", text ?? "—"],
            ["分辨率比例", ratio ?? "—"],
            ["比例偏差", deviationText],
            ["总像素", metrics ? numberFormat.format(metrics.pixels) : "—"],
            ["百万像素（MP）", metrics ? formatMegapixels(metrics.megapixels) : "—"],
          ].map(([label, value]) => <div key={label} className="min-w-28 max-w-full space-y-1"><dt className="text-muted-foreground">{label}</dt><dd className="font-medium tabular-nums [overflow-wrap:anywhere]">{value}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}
