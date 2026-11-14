import { useId, useState, type ReactNode } from "react";
import { inspectDimensions, parseRatio, ratioDeviationPercent, type Dimensions } from "./calculator";

export function ResolutionPreview({ dimensions: currentDimensions, sourceDimensions, stale, target, rounded, scalingInfo, copyAction }: {
  dimensions?: Dimensions;
  sourceDimensions: Dimensions;
  stale: boolean;
  target?: string;
  rounded: boolean;
  scalingInfo?: ReactNode;
  copyAction?: ReactNode;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const clipId = useId();
  const dotsId = useId();
  const [snapshot, setSnapshot] = useState(currentDimensions ?? sourceDimensions);
  // Preserve the last valid rendered result while dimensions or scale are incomplete.
  if (currentDimensions && (currentDimensions.width !== snapshot.width || currentDimensions.height !== snapshot.height)) {
    setSnapshot(currentDimensions);
  }
  const dimensions = currentDimensions ?? snapshot;
  const scale = Math.min(460 / Math.max(dimensions.width, sourceDimensions.width), 260 / Math.max(dimensions.height, sourceDimensions.height));
  const width = dimensions.width * scale;
  const height = dimensions.height * scale;
  const x = (560 - width) / 2;
  const y = (340 - height) / 2;
  const actual = inspectDimensions(dimensions).ratio;
  const ratio = `${actual.width}:${actual.height}`;
  const previewRatio = target ?? ratio;
  const targetParts = target?.split(":");
  const differs = targetParts ? ratioDeviationPercent(dimensions, parseRatio(targetParts[0], targetParts[1])) > 0 : false;
  const ratioFontSize = 26;
  const ratioLabelPadding = 24;
  const sourceWidth = sourceDimensions.width * scale;
  const sourceHeight = sourceDimensions.height * scale;
  const sourceX = (560 - sourceWidth) / 2;
  const sourceY = (340 - sourceHeight) / 2;
  const showReference = !stale && (dimensions.width !== sourceDimensions.width || dimensions.height !== sourceDimensions.height);
  // Each ruler follows its own frame; move the ratio instead of detaching a measurement.
  const compactReference = sourceWidth < 80 && sourceHeight < 80;
  const sourceWidthLabelY = sourceY + sourceHeight + 28;
  const ratioFallbackY = showReference && sourceWidthLabelY > 300 ? sourceWidthLabelY - 40 : 324;
  const fits = width > previewRatio.length * ratioFontSize * 0.65 + ratioLabelPadding && height > ratioFontSize + ratioLabelPadding && (!showReference || sourceHeight > 100);
  const sourceRulerY = sourceWidthLabelY - 18;
  const sourceRulerX = sourceX - 12;
  // Reserve space for the result width label even when a narrow frame cannot contain it.
  const resultWidthLabelHalfWidth = `${dimensions.width} px`.length * 26 * 0.65 / 2;
  const resultWidthLabelY = Math.max(24, y - 20);
  const sourceHeightLabelHalfHeight = `${sourceDimensions.height} px`.length * 22 * 0.65 / 2;
  const sharesWidthLabelRow = resultWidthLabelY > 170 - sourceHeightLabelHalfHeight && resultWidthLabelY - 26 < 170 + sourceHeightLabelHalfHeight;
  const sourceHeightLabelX = sharesWidthLabelRow ? Math.min(sourceRulerX - 16, 280 - resultWidthLabelHalfWidth - 32) : sourceRulerX - 16;
  const resultHeightLabelX = Math.max(x + width + 34, 280 + resultWidthLabelHalfWidth + 32);
  const orientation = dimensions.width === dimensions.height ? "正方形" : dimensions.width > dimensions.height ? "横屏" : "竖屏";

  return (
    <section aria-label="实时预览" className="@container min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-medium">实时预览</h2>
        {stale && <span className="text-sm text-muted-foreground">上次有效结果</span>}
      </div>
      <div className="h-48 overflow-hidden rounded-md bg-muted/50 sm:h-56 lg:h-80">
        <svg viewBox="0 0 560 340" role="img" aria-labelledby={titleId} aria-describedby={descriptionId} className="block h-full w-full">
          <title id={titleId}>尺寸预览</title>
          <desc id={descriptionId}>{`${stale ? "上次有效结果：" : ""}${dimensions.width} × ${dimensions.height} px，实际比例 ${ratio}${target ? `，目标比例 ${target}` : ""}${showReference ? `，原始尺寸 ${sourceDimensions.width} × ${sourceDimensions.height} px（虚线）` : ""}`}</desc>
          <defs>
            <clipPath id={clipId}><rect x={x} y={y} width={width} height={height} /></clipPath>
            <pattern id={dotsId} width="13" height="13" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.8" className="fill-primary/20" />
            </pattern>
          </defs>
          <rect data-slot="preview-result" x={x} y={y} width={width} height={height} className="fill-primary/10 stroke-foreground/60" strokeWidth="1.5" />
          <rect aria-hidden="true" x={x} y={y} width={width} height={height} clipPath={`url(#${clipId})`} fill={`url(#${dotsId})`} className="pointer-events-none" />
          <g clipPath={`url(#${clipId})`} className="stroke-foreground/20" strokeWidth="0.75">
            {[1, 2].map(step => <g key={step}>
              <line x1={x + width * step / 3} y1={y} x2={x + width * step / 3} y2={y + height} />
              <line x1={x} y1={y + height * step / 3} x2={x + width} y2={y + height * step / 3} />
            </g>)}
          </g>
          {showReference && <>
            <rect data-slot="preview-source" x={sourceX} y={sourceY} width={sourceWidth} height={sourceHeight} fill="none" className="stroke-muted-foreground" strokeWidth="1" strokeDasharray="5 4" />
            <g data-slot="preview-source-measurements" textAnchor="middle" className="fill-muted-foreground text-[22px] tabular-nums sm:text-sm">
              <path d={`
                M${sourceX},${sourceY + sourceHeight}V${sourceRulerY - 3}
                M${sourceX + sourceWidth},${sourceY + sourceHeight}V${sourceRulerY - 3}
                M${sourceX},${sourceRulerY - 3}v6m0,-3h${sourceWidth}m0,-3v6
                M${sourceX},${sourceY}H${sourceRulerX - 3}
                M${sourceX},${sourceY + sourceHeight}H${sourceRulerX - 3}
                M${sourceRulerX - 3},${sourceY}h6m-3,0v${sourceHeight}m-3,0h6
              `} fill="none" className="stroke-muted-foreground" strokeWidth="0.75" />
              <text x="280" y={sourceWidthLabelY}>{compactReference ? `${sourceDimensions.width} × ${sourceDimensions.height} px` : `${sourceDimensions.width} px`}</text>
              {!compactReference && <text transform={`translate(${sourceHeightLabelX} 170) rotate(-90)`}>{sourceDimensions.height} px</text>}
            </g>
          </>}
          <path d={`M${x},${y - 6}v-6m0,3h${width}m0,-3v6 M${x + width + 12},${y}h6m-3,0v${height}m-3,0h6`} fill="none" className="stroke-foreground/60" />
          <g textAnchor="middle" className="fill-foreground text-[26px] tabular-nums sm:text-sm">
            <text x="280" y={resultWidthLabelY}>{dimensions.width} px</text>
            <text transform={`translate(${resultHeightLabelX} 170) rotate(90)`}>{dimensions.height} px</text>
            <text x="280" y={fits ? 178 : ratioFallbackY} fontSize={fits ? ratioFontSize : 16} fontWeight="500">{previewRatio}</text>
          </g>
        </svg>
      </div>
      <div className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] content-start items-center gap-x-3 gap-y-2 @[32rem]:min-h-10 @[32rem]:grid-cols-[auto_minmax(0,1fr)_auto]">
        <div className="order-1 flex min-h-8 min-w-0 flex-wrap items-center gap-2 pointer-coarse:min-h-11">
          <output aria-label="缩放结果" className="min-w-0 text-xl font-semibold tabular-nums [overflow-wrap:anywhere]">{stale ? "—" : `${dimensions.width} × ${dimensions.height} px`}</output>
          {copyAction}
        </div>
        <div className="order-3 col-span-2 flex min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-1 text-xs text-muted-foreground tabular-nums @[32rem]:order-2 @[32rem]:col-span-1">
          <span className="min-w-0 font-medium text-foreground [overflow-wrap:anywhere]">{differs ? `${target} ≈ ${ratio}` : ratio}</span>
          {!stale && rounded && !differs && <span className="text-xs">已取整</span>}
          {scalingInfo}
        </div>
        <span className="order-2 justify-self-end rounded-md border px-2 py-1 text-xs text-muted-foreground @[32rem]:order-3">{orientation}</span>
      </div>
    </section>
  );
}
