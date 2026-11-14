import { describe, expect, it } from "vitest";
import { dimensionsFromRatio, inspectDimensions, parsePixels, parseRatio, ratioDeviationPercent, scaleDimensions } from "./calculator";

describe("relative aspect ratio deviation", () => {
  it("returns zero for exact matches and measures rounding on either side", () => {
    expect(ratioDeviationPercent({ width: 1080, height: 1920 }, { width: 9, height: 16 })).toBe(0);
    expect(ratioDeviationPercent({ width: 1920, height: 3413 }, { width: 9, height: 16 })).toBeCloseTo(0.0097665788, 9);
    expect(ratioDeviationPercent({ width: 1000, height: 563 }, { width: 16, height: 9 })).toBeCloseTo(0.0888099467, 9);
  });

  it("retains tiny nonzero deviations near the safe integer limit", () => {
    const largest = Number.MAX_SAFE_INTEGER;
    expect(ratioDeviationPercent({ width: largest, height: 1 }, { width: largest - 1, height: 1 })).toBeGreaterThan(0);
    expect(() => ratioDeviationPercent({ width: 10, height: 10 }, { width: 0, height: 1 })).toThrow();
  });
});

describe("resolution measurements", () => {
  it("computes exact pixels, decimal megapixels and the reduced aspect ratio", () => {
    expect(inspectDimensions({ width: 1920, height: 1080 })).toEqual({ pixels: 2073600, megapixels: "2.0736", ratio: { width: 16, height: 9 } });
    expect(inspectDimensions({ width: 1080, height: 1920 }).ratio).toEqual({ width: 9, height: 16 });
    expect(inspectDimensions({ width: 1, height: 1 }).pixels).toBe(1);
    expect(inspectDimensions({ width: 997, height: 991 }).ratio).toEqual({ width: 997, height: 991 });
  });

  it("preserves exact megapixels at the maximum supported pixel count", () => {
    expect(String(inspectDimensions({ width: Number.MAX_SAFE_INTEGER, height: 1 }).megapixels)).toBe("9007199254.740991");
    expect(String(inspectDimensions({ width: 1, height: 1 }).megapixels)).toBe("0.000001");
  });

  it("keeps empty input distinct from invalid pixels", () => {
    expect(parsePixels("")).toBeNull();
    expect(parsePixels("  ")).toBeNull();
    expect(parsePixels(" 001920 ")).toBe(1920);
    for (const value of ["0", "-1", "1.5", "1e3", "NaN", "Infinity", "12px", "9007199254740992"]) {
      expect(() => parsePixels(value)).toThrow();
    }
  });

  it("rejects invalid dimensions and inexact pixel totals", () => {
    for (const value of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(() => inspectDimensions({ width: value, height: 10 })).toThrow();
      expect(() => inspectDimensions({ width: 10, height: value })).toThrow();
    }
    expect(inspectDimensions({ width: Number.MAX_SAFE_INTEGER, height: 1 }).pixels).toBe(Number.MAX_SAFE_INTEGER);
    expect(() => inspectDimensions({ width: Number.MAX_SAFE_INTEGER, height: 2 })).toThrow(/精确/);
  });
});

describe("ratio dimensions", () => {
  it("keeps the known side and derives either width or height", () => {
    expect(dimensionsFromRatio({ width: 16, height: 9 }, { axis: "width", value: 1920 })).toEqual({ dimensions: { width: 1920, height: 1080 }, rounded: false });
    expect(dimensionsFromRatio({ width: 16, height: 9 }, { axis: "height", value: 1080 })).toEqual({ dimensions: { width: 1920, height: 1080 }, rounded: false });
    expect(dimensionsFromRatio({ width: 9, height: 16 }, { axis: "width", value: 1080 }).dimensions).toEqual({ width: 1080, height: 1920 });
  });

  it("rounds only the derived side to the nearest pixel, with halves upward", () => {
    expect(dimensionsFromRatio({ width: 16, height: 9 }, { axis: "width", value: 1000 })).toEqual({ dimensions: { width: 1000, height: 563 }, rounded: true });
    expect(dimensionsFromRatio({ width: 3, height: 2 }, { axis: "height", value: 1 }).dimensions).toEqual({ width: 2, height: 1 });
  });

  it("rejects zero-pixel results, invalid ratios and integer overflow", () => {
    expect(() => dimensionsFromRatio({ width: 1000, height: 1 }, { axis: "width", value: 1 })).toThrow(/1 像素/);
    expect(() => dimensionsFromRatio({ width: 0, height: 9 }, { axis: "width", value: 100 })).toThrow();
    expect(() => dimensionsFromRatio({ width: 16, height: 9 }, { axis: "height", value: -1 })).toThrow();
    expect(() => dimensionsFromRatio({ width: Number.MAX_SAFE_INTEGER, height: 1 }, { axis: "height", value: 2 })).toThrow(/精确/);
  });
});

describe("dimension scaling", () => {
  const source = { width: 1920, height: 1080 };

  it("scales original dimensions for 1x, 2x, 3x and decimal factors", () => {
    for (const factor of ["1", "2", "3"]) {
      expect(scaleDimensions(source, factor).dimensions).toEqual({ width: 1920 * Number(factor), height: 1080 * Number(factor) });
    }
    expect(scaleDimensions(source, ".5").dimensions).toEqual({ width: 960, height: 540 });
    expect(scaleDimensions(source, "1.").dimensions).toEqual(source);
    expect(scaleDimensions({ width: 1000, height: 1000 }, "1.005")).toEqual({ dimensions: { width: 1005, height: 1005 }, rounded: false });
    expect(scaleDimensions({ width: 3, height: 5 }, "0.5")).toEqual({ dimensions: { width: 2, height: 3 }, rounded: true });
  });

  it("rejects invalid scaling, impossible dimensions and unsafe outputs", () => {
    for (const factor of ["", "0", "-1", "NaN", "Infinity", "1e3", ".", "1".repeat(65)]) {
      expect(() => scaleDimensions(source, factor)).toThrow();
    }
    expect(() => scaleDimensions(source, "0.000001")).toThrow(/1 像素/);
    expect(() => scaleDimensions(source, "99999999999999999")).toThrow(/精确/);
    expect(() => scaleDimensions({ width: 0, height: 10 }, "2")).toThrow();
  });
});

describe("decimal target ratios", () => {
  it("reduces decimal strings exactly before deriving integer pixel dimensions", () => {
    expect(parseRatio("2.39", "1")).toEqual({ width: 239, height: 100 });
    expect(parseRatio("1.5", ".5")).toEqual({ width: 3, height: 1 });
    expect(parseRatio("0.000001", "0.000002")).toEqual({ width: 1, height: 2 });
    expect(dimensionsFromRatio(parseRatio("2.39", "1"), { axis: "height", value: 1000 }).dimensions).toEqual({ width: 2390, height: 1000 });
  });

  it("rejects invalid or excessive precision and identifies the offending ratio side", () => {
    for (const value of ["0", "-1", "1e3", "1.0000001", ".", "2.", "1".repeat(65)]) {
      expect(() => parseRatio(value, "9")).toThrow();
    }
    try { parseRatio("16", "-1"); } catch (error) {
      expect(error).toMatchObject({ axis: "height" });
    }
    expect(parseRatio("9007199254740991", "1")).toEqual({ width: Number.MAX_SAFE_INTEGER, height: 1 });
  });
});
