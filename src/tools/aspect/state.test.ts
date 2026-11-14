import { describe, expect, it } from "vitest";
import { initialWorkbench, updateWorkbench } from "./state";

const input = (state: ReturnType<typeof initialWorkbench>, field: "width" | "height" | "ratioWidth" | "ratioHeight", value: string) => updateWorkbench(state, { type: "input", field, value });

describe("resolution workbench", () => {
  it("preserves the target ratio through rounded edits on either axis", () => {
    let state = input(initialWorkbench(), "width", "1000");
    expect(state.draft).toMatchObject({ width: "1000", height: "563", ratioWidth: "16", ratioHeight: "9" });
    expect(state.result).toMatchObject({ status: "ready", value: { rounded: true } });
    state = input(state, "height", "1080");
    expect(state.draft).toMatchObject({ width: "1920", height: "1080", ratioWidth: "16", ratioHeight: "9" });
    state = input(state, "width", "1921");
    state = input(state, "width", "1920");
    expect(state.draft.height).toBe("1080");
  });

  it("edits freely when unlocked and captures the actual ratio on relock", () => {
    let state = updateWorkbench(initialWorkbench(), { type: "lock" });
    state = input(state, "width", "1000");
    expect(state.draft).toMatchObject({ width: "1000", height: "1080", ratioWidth: "25", ratioHeight: "27" });
    state = updateWorkbench(state, { type: "lock" });
    state = input(state, "width", "2000");
    expect(state.draft.height).toBe("2160");
  });

  it("applies decimal ratios using the last edited dimension and enables locking", () => {
    let state = input(initialWorkbench(), "height", "1000");
    state = updateWorkbench(state, { type: "ratio", width: "2.39", height: "1" });
    expect(state.draft).toMatchObject({ width: "2390", height: "1000", ratioWidth: "2.39", ratioHeight: "1" });
    state = updateWorkbench(state, { type: "lock" });
    state = input(state, "ratioWidth", "1");
    expect(state.locked).toBe(true);
    expect(state.draft.width).toBe("10");
  });

  it("swaps actual dimensions and target without introducing another rounding step", () => {
    let state = input(initialWorkbench(), "width", "1000");
    state = updateWorkbench(state, { type: "swap" });
    expect(state.draft).toEqual({ width: "563", height: "1000", ratioWidth: "9", ratioHeight: "16" });
    expect(state.result).toMatchObject({ status: "ready", value: { dimensions: { width: 563, height: 1000 }, rounded: true } });
    state = updateWorkbench(state, { type: "swap" });
    expect(state.draft).toMatchObject({ width: "1000", height: "563" });
  });

  it("keeps unfinished drafts and a valid preview snapshot, then recovers", () => {
    let state = input(initialWorkbench(), "width", "");
    expect(state.result.status).toBe("pending");
    expect(state.snapshot).toEqual({ width: 1920, height: 1080 });
    expect(state.draft.width).toBe("");
    state = input(state, "width", "1000");
    state = input(state, "ratioWidth", "2.");
    expect(state.result.status).toBe("pending");
    expect(state.draft.ratioWidth).toBe("2.");
    state = input(state, "ratioWidth", "2.39");
    expect(state.result.status).toBe("ready");
    expect(state.draft.height).toBe("3766");
  });

  it("attributes invalid drafts to their field and does not allow stale locking", () => {
    let state = input(initialWorkbench(), "ratioHeight", "-1");
    expect(state.result).toMatchObject({ status: "field-error", field: "ratioHeight" });
    expect(updateWorkbench(state, { type: "lock" })).toBe(state);
    state = input(state, "ratioHeight", "9");
    state = input(state, "width", "-1");
    expect(state.result).toMatchObject({ status: "field-error", field: "width" });
    expect(state.snapshot).toEqual({ width: 1920, height: 1080 });
    state = input(state, "width", "1920");
    expect(state.result.status).toBe("ready");
  });

  it("keeps computation failures separate from valid individual fields", () => {
    let state = updateWorkbench(initialWorkbench(), { type: "ratio", width: "1000000", height: "1" });
    state = input(state, "width", "1");
    expect(state.result).toMatchObject({ status: "error", message: expect.stringContaining("1 像素") });
    state = input(state, "width", "1000000");
    expect(state.result.status).toBe("ready");
  });

  it("full resolution presets replace the target ratio and reset restores defaults", () => {
    let state = updateWorkbench(initialWorkbench(), { type: "ratio", width: "1", height: "1" });
    state = updateWorkbench(state, { type: "resolution", dimensions: { width: 2048, height: 1080 } });
    expect(state.draft).toEqual({ width: "2048", height: "1080", ratioWidth: "256", ratioHeight: "135" });
    expect(state.dominant).toBe("width");
    expect(updateWorkbench(state, { type: "reset" })).toEqual(initialWorkbench());
  });

  it("free dimensions still reject unsafe pixel totals and retain exact boundaries", () => {
    let state = updateWorkbench(initialWorkbench(), { type: "lock" });
    state = input(state, "height", "1");
    state = input(state, "width", "9007199254740991");
    expect(state.result.status).toBe("ready");
    state = input(state, "height", "2");
    expect(state.result.status).toBe("error");
  });
});

describe("applying calculated reference dimensions", () => {
  it("preserves decimal target ratios instead of capturing the rounded actual ratio", () => {
    let state = updateWorkbench(initialWorkbench(), { type: "ratio", width: "2.39", height: "1" });
    state = updateWorkbench(state, { type: "reference", known: { axis: "height", value: 1080 } });
    expect(state.draft).toEqual({ width: "2581", height: "1080", ratioWidth: "2.39", ratioHeight: "1" });
    state = input(state, "height", "1000");
    expect(state.draft.width).toBe("2390");
  });

  it("locks the selected target, updates the driving axis and retains raw equivalent proportions", () => {
    let state = updateWorkbench(initialWorkbench(), { type: "lock" });
    state = updateWorkbench(state, { type: "reference", known: { axis: "width", value: 1280 } });
    expect(state.locked).toBe(true);
    expect(state.dominant).toBe("width");
    expect(state.draft).toMatchObject({ width: "1280", height: "720", ratioWidth: "16", ratioHeight: "9" });
    state = input(state, "ratioWidth", "32");
    state = input(state, "ratioHeight", "18");
    state = updateWorkbench(state, { type: "reference", known: { axis: "height", value: 1080 } });
    expect(state.draft).toEqual({ width: "1920", height: "1080", ratioWidth: "32", ratioHeight: "18" });
  });

  it("recovers invalid dimensions from a valid target and does not replace an invalid target", () => {
    let state = input(initialWorkbench(), "width", "-1");
    state = updateWorkbench(state, { type: "reference", known: { axis: "height", value: 720 } });
    expect(state.result.status).toBe("ready");
    expect(state.draft.width).toBe("1280");
    state = input(state, "ratioWidth", "0");
    state = updateWorkbench(state, { type: "reference", known: { axis: "height", value: 1080 } });
    expect(state.result).toMatchObject({ status: "field-error", field: "ratioWidth" });
    expect(state.draft.ratioWidth).toBe("0");
  });
});
