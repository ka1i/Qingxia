import { dimensionsFromRatio, parsePixels, type DimensionResult, type Dimensions } from "./calculator";

export type PresetResolution = { kind: "preset"; name: string; dimensions: Dimensions; rounded: false };
export type CalculatedResolution = DimensionResult & { kind: "calculated"; known: { axis: "width" | "height"; value: number } };
export type ResolutionReference = PresetResolution | CalculatedResolution;

export const resolutionPresets: readonly PresetResolution[] = [
  { name: "HD", width: 1280, height: 720 },
  { name: "Full HD", width: 1920, height: 1080 },
  { name: "DCI 2K", width: 2048, height: 1080 },
  { name: "QHD", width: 2560, height: 1440 },
  { name: "UHD 4K", width: 3840, height: 2160 },
  { name: "DCI 4K", width: 4096, height: 2160 },
  { name: "UHD 8K", width: 7680, height: 4320 },
].map(({ name, ...dimensions }) => ({ kind: "preset", name, dimensions, rounded: false }));

export function resolutionPresetsForOrientation(orientation: "landscape" | "portrait"): readonly PresetResolution[] {
  if (orientation === "landscape") return resolutionPresets;
  return resolutionPresets.map(preset => ({
    ...preset,
    dimensions: { width: preset.dimensions.height, height: preset.dimensions.width },
  }));
}

export function findResolutionPreset(dimensions: Dimensions): PresetResolution | undefined {
  return resolutionPresetsForOrientation(dimensions.width < dimensions.height ? "portrait" : "landscape")
    .find(preset => preset.dimensions.width === dimensions.width && preset.dimensions.height === dimensions.height);
}

// Using the short edge gives comparable landscape and portrait sizes.
const commonShortEdges = [360, 480, 720, 1080, 1440, 2160, 4320];

export function referencesForRatio(ratio: Dimensions): ResolutionReference[] {
  parsePixels(String(ratio.width));
  parsePixels(String(ratio.height));
  const presets = resolutionPresetsForOrientation(ratio.width < ratio.height ? "portrait" : "landscape");
  const matches = presets.filter(({ dimensions }) =>
    BigInt(dimensions.width) * BigInt(ratio.height) === BigInt(dimensions.height) * BigInt(ratio.width));
  if (matches.length) return matches;

  const axis = ratio.width >= ratio.height ? "height" : "width";
  return commonShortEdges.flatMap(value => {
    const known: CalculatedResolution["known"] = { axis, value };
    try {
      return [{ kind: "calculated" as const, known, ...dimensionsFromRatio(ratio, known) }];
    } catch {
      // Valid ratios can exceed the supported pixel range at a reference size.
      return [];
    }
  });
}
