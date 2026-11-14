export type Dimensions = { width: number; height: number };
export type DimensionResult = { dimensions: Dimensions; rounded: boolean };
type Fraction = { numerator: bigint; denominator: bigint };

const maxExactInteger = BigInt(Number.MAX_SAFE_INTEGER);
const precisionError = "尺寸或总像素超出精确计算范围，请减小数值。";

function checkPixels(value: number) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error("像素与比例必须为正整数，且不能超出精确计算范围。");
  }
}

export function parsePixels(value: string): number | null {
  const text = value.trim();
  if (!text) return null;
  if (!/^\d+$/.test(text)) throw new Error("请输入正整数，不要包含小数或单位。");
  const pixels = Number(text);
  checkPixels(pixels);
  return pixels;
}

export function inspectDimensions({ width, height }: Dimensions) {
  checkPixels(width);
  checkPixels(height);
  const pixels = BigInt(width) * BigInt(height);
  if (pixels > maxExactInteger) throw new Error(precisionError);
  let a = width;
  let b = height;
  while (b) [a, b] = [b, a % b];
  // A floating-point division loses the last decimal near the safe integer limit.
  const million = BigInt(1_000_000);
  const fraction = String(pixels % million).padStart(6, "0").replace(/0+$/, "");
  const megapixels = `${pixels / million}${fraction ? `.${fraction}` : ""}`;
  return { pixels: Number(pixels), megapixels, ratio: { width: width / a, height: height / a } };
}

// Absolute relative difference between width/height and the target width/height, in percent.
export function ratioDeviationPercent(dimensions: Dimensions, target: Dimensions): number {
  inspectDimensions(dimensions);
  checkPixels(target.width);
  checkPixels(target.height);
  const actual = BigInt(dimensions.width) * BigInt(target.height);
  const expected = BigInt(dimensions.height) * BigInt(target.width);
  const difference = actual >= expected ? actual - expected : expected - actual;
  return Number(difference) / Number(expected) * 100;
}

function checkedDimensions(width: bigint, height: bigint): Dimensions {
  if (width < BigInt(1) || height < BigInt(1)) throw new Error("结果不足 1 像素，请调整比例或倍数。");
  if (width > maxExactInteger || height > maxExactInteger) throw new Error(precisionError);
  const dimensions = { width: Number(width), height: Number(height) };
  inspectDimensions(dimensions);
  return dimensions;
}

function roundPixel(numerator: bigint, denominator: bigint) {
  return (numerator * BigInt(2) + denominator) / (denominator * BigInt(2));
}

export class RatioInputError extends Error {
  constructor(readonly axis: "width" | "height", message: string) {
    super(message);
  }
}

export function parseRatio(width: string, height: string): Dimensions {
  function component(raw: string, axis: "width" | "height") {
    const text = raw.trim();
    if (text.length > 64 || !/^(?:\d+(?:\.\d{1,6})?|\.\d{1,6})$/.test(text)) {
      throw new RatioInputError(axis, "比例请输入正数，最多支持 6 位小数。");
    }
    const [whole, decimals = ""] = text.split(".");
    const value = BigInt(whole || "0") * BigInt(1_000_000) + BigInt(decimals.padEnd(6, "0"));
    if (value === BigInt(0) || value > maxExactInteger * BigInt(1_000_000)) {
      throw new RatioInputError(axis, "比例必须大于 0，且不能超出精确计算范围。");
    }
    return value;
  }
  const w = component(width, "width");
  const h = component(height, "height");
  let a = w;
  let b = h;
  while (b) [a, b] = [b, a % b];
  if (w / a > maxExactInteger || h / a > maxExactInteger) throw new Error(precisionError);
  return { width: Number(w / a), height: Number(h / a) };
}

export function dimensionsFromRatio(ratio: Dimensions, known: { axis: "width" | "height"; value: number }): DimensionResult {
  checkPixels(ratio.width);
  checkPixels(ratio.height);
  checkPixels(known.value);
  const numerator = BigInt(known.value) * BigInt(known.axis === "width" ? ratio.height : ratio.width);
  const denominator = BigInt(known.axis === "width" ? ratio.width : ratio.height);
  const derived = roundPixel(numerator, denominator);
  const fixed = BigInt(known.value);
  return {
    dimensions: checkedDimensions(known.axis === "width" ? fixed : derived, known.axis === "width" ? derived : fixed),
    rounded: numerator % denominator !== BigInt(0),
  };
}

export function parseScale(value: string): Fraction {
  const text = value.trim();
  // Bound BigInt parsing for pasted input, while keeping exact decimal arithmetic.
  if (text.length > 64 || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) {
    throw new Error("请输入有效的正数缩放倍数，例如 0.5 或 2。");
  }
  const [whole, fraction = ""] = text.split(".");
  const numerator = BigInt((whole || "0") + fraction);
  if (numerator === BigInt(0)) throw new Error("缩放倍数必须大于 0。");
  return { numerator, denominator: BigInt(10) ** BigInt(fraction.length) };
}

export function scaleDimensions(source: Dimensions, factor: string): DimensionResult {
  inspectDimensions(source);
  const scale = parseScale(factor);
  const width = BigInt(source.width) * scale.numerator;
  const height = BigInt(source.height) * scale.numerator;
  return {
    dimensions: checkedDimensions(roundPixel(width, scale.denominator), roundPixel(height, scale.denominator)),
    rounded: width % scale.denominator !== BigInt(0) || height % scale.denominator !== BigInt(0),
  };
}
