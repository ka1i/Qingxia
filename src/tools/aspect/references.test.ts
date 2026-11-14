import { describe, expect, it } from "vitest";
import { findResolutionPreset, referencesForRatio, resolutionPresets, resolutionPresetsForOrientation } from "./references";

const sizes = (ratio: { width: number; height: number }) => referencesForRatio(ratio).map(row => row.dimensions);

describe("resolution references", () => {
  it("filters exact equivalent ratios without conflating UHD, QHD and DCI", () => {
    expect(referencesForRatio({ width: 32, height: 18 }).map(row => row.kind === "preset" && row.name)).toEqual(["HD", "Full HD", "QHD", "UHD 4K", "UHD 8K"]);
    expect(referencesForRatio({ width: 256, height: 135 }).map(row => row.kind === "preset" && row.name)).toEqual(["DCI 2K", "DCI 4K"]);
    expect(resolutionPresets.find(row => row.name === "QHD")?.dimensions).toEqual({ width: 2560, height: 1440 });
  });

  it("recognizes rotated standard sizes for portrait ratios", () => {
    const rows = referencesForRatio({ width: 9, height: 16 });
    expect(rows.map(row => row.kind === "preset" && row.name)).toEqual(["HD", "Full HD", "QHD", "UHD 4K", "UHD 8K"]);
    expect(rows.find(row => row.kind === "preset" && row.name === "Full HD")?.dimensions).toEqual({ width: 1080, height: 1920 });
    expect(referencesForRatio({ width: 135, height: 256 }).map(row => row.kind === "preset" && row.name)).toEqual(["DCI 2K", "DCI 4K"]);
  });

  it("still calculates custom portrait ratios without assigning standard names", () => {
    const rows = referencesForRatio({ width: 3, height: 4 });
    expect(rows.every(row => row.kind === "calculated")).toBe(true);
    expect(rows).toContainEqual({ kind: "calculated", known: { axis: "width", value: 1080 }, dimensions: { width: 1080, height: 1440 }, rounded: false });
  });

  it("marks rounded calculated sizes and uses the exact target ratio", () => {
    const rows = referencesForRatio({ width: 239, height: 100 });
    expect(rows).toContainEqual({ kind: "calculated", known: { axis: "height", value: 1080 }, dimensions: { width: 2581, height: 1080 }, rounded: true });
    expect(rows).toContainEqual({ kind: "calculated", known: { axis: "height", value: 720 }, dimensions: { width: 1721, height: 720 }, rounded: true });
  });

  it("does not treat ultrawide marketing resolutions as exact 21:9", () => {
    const rows = referencesForRatio({ width: 21, height: 9 });
    expect(rows.every(row => row.kind === "calculated")).toBe(true);
    expect(sizes({ width: 21, height: 9 })).toContainEqual({ width: 2520, height: 1080 });
    expect(sizes({ width: 21, height: 9 })).not.toContainEqual({ width: 2560, height: 1080 });
  });

  it("omits sizes outside exact pixel limits and rejects invalid ratios", () => {
    expect(referencesForRatio({ width: Number.MAX_SAFE_INTEGER, height: 1 })).toEqual([]);
    for (const width of [0, -1, 1.5, Infinity]) expect(() => referencesForRatio({ width, height: 1 })).toThrow();
  });
});


describe("resolution identification", () => {
  it("identifies every exact preset in both orientations without changing the canonical catalog", () => {
    for (const preset of resolutionPresets) {
      const rotated = { width: preset.dimensions.height, height: preset.dimensions.width };
      expect(findResolutionPreset(preset.dimensions)).toEqual(preset);
      expect(findResolutionPreset(rotated)).toEqual({ ...preset, dimensions: rotated });
    }
    expect(resolutionPresetsForOrientation("portrait")).toHaveLength(resolutionPresets.length);
    expect(resolutionPresets.find(preset => preset.name === "Full HD")?.dimensions).toEqual({ width: 1920, height: 1080 });
  });

  it("does not identify approximate, scaled or square dimensions as a named standard", () => {
    for (const dimensions of [{ width: 1080, height: 1919 }, { width: 540, height: 960 }, { width: 1080, height: 1080 }]) {
      expect(findResolutionPreset(dimensions)).toBeUndefined();
    }
  });
});
