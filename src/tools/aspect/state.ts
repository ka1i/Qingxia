import { dimensionsFromRatio, inspectDimensions, parsePixels, parseRatio, RatioInputError, type DimensionResult, type Dimensions } from "./calculator";

export type WorkbenchField = "width" | "height" | "ratioWidth" | "ratioHeight";
export type Calculation<T, Field extends string = WorkbenchField> =
  | { status: "pending" }
  | { status: "ready"; value: T }
  | { status: "field-error"; field: Field; message: string }
  | { status: "error"; message: string };
export type WorkbenchState = {
  draft: Record<WorkbenchField, string>;
  locked: boolean;
  dominant: "width" | "height";
  result: Calculation<DimensionResult>;
  snapshot: Dimensions;
};
type Action =
  | { type: "input"; field: WorkbenchField; value: string }
  | { type: "ratio"; width: string; height: string }
  | { type: "resolution"; dimensions: Dimensions }
  | { type: "reference"; known: { axis: "width" | "height"; value: number } }
  | { type: "lock" | "swap" | "reset" };

class FieldError extends Error {
  constructor(readonly field: WorkbenchField, message: string) { super(message); }
}

function reconcile(state: WorkbenchState, convert: boolean): WorkbenchState {
  const draft = { ...state.draft };
  const fields: WorkbenchField[] = convert ? [state.dominant, "ratioWidth", "ratioHeight"] : ["width", "height"];
  if (fields.some(field => !draft[field].trim() || (field.startsWith("ratio") && /^\d*\.$/.test(draft[field].trim())))) {
    return { ...state, result: { status: "pending" } };
  }
  try {
    function pixel(field: "width" | "height") {
      try { return parsePixels(draft[field])!; } catch (error) {
        throw new FieldError(field, error instanceof Error ? error.message : "请输入有效像素值。");
      }
    }
    let value: DimensionResult;
    if (convert) {
      const ratio = parseRatio(draft.ratioWidth, draft.ratioHeight);
      value = dimensionsFromRatio(ratio, { axis: state.dominant, value: pixel(state.dominant) });
      const other = state.dominant === "width" ? "height" : "width";
      draft[other] = String(value.dimensions[other]);
    } else {
      const dimensions = { width: pixel("width"), height: pixel("height") };
      const actual = inspectDimensions(dimensions).ratio;
      if (!state.locked) {
        draft.ratioWidth = String(actual.width);
        draft.ratioHeight = String(actual.height);
      }
      const target = parseRatio(draft.ratioWidth, draft.ratioHeight);
      value = { dimensions, rounded: BigInt(dimensions.width) * BigInt(target.height) !== BigInt(dimensions.height) * BigInt(target.width) };
    }
    return { ...state, draft, result: { status: "ready", value }, snapshot: value.dimensions };
  } catch (error) {
    const message = error instanceof Error ? error.message : "无法计算，请检查输入。";
    if (error instanceof FieldError) return { ...state, result: { status: "field-error", field: error.field, message } };
    if (error instanceof RatioInputError) return { ...state, result: { status: "field-error", field: error.axis === "width" ? "ratioWidth" : "ratioHeight", message } };
    return { ...state, result: { status: "error", message } };
  }
}

export function initialWorkbench(): WorkbenchState {
  const dimensions = { width: 1920, height: 1080 };
  return {
    draft: { width: "1920", height: "1080", ratioWidth: "16", ratioHeight: "9" },
    locked: true, dominant: "width", result: { status: "ready", value: { dimensions, rounded: false } }, snapshot: dimensions,
  };
}

export function updateWorkbench(state: WorkbenchState, action: Action): WorkbenchState {
  switch (action.type) {
    case "reset": return initialWorkbench();
    case "input": {
      const dimension = action.field === "width" || action.field === "height";
      return reconcile({
        ...state,
        draft: { ...state.draft, [action.field]: action.value },
        dominant: dimension ? action.field as "width" | "height" : state.dominant,
        locked: dimension ? state.locked : true,
      }, dimension ? state.locked : true);
    }
    case "ratio": return reconcile({ ...state, locked: true, draft: { ...state.draft, ratioWidth: action.width, ratioHeight: action.height } }, true);
    case "lock": {
      if (state.result.status !== "ready") return state;
      const actual = inspectDimensions(state.result.value.dimensions).ratio;
      return reconcile({ ...state, locked: !state.locked, draft: { ...state.draft, ratioWidth: String(actual.width), ratioHeight: String(actual.height) } }, false);
    }
    case "swap": return reconcile({ ...state,
      draft: { width: state.draft.height, height: state.draft.width, ratioWidth: state.draft.ratioHeight, ratioHeight: state.draft.ratioWidth },
      dominant: state.dominant === "width" ? "height" : "width",
    }, false);
    case "reference": return reconcile({ ...state, locked: true, dominant: action.known.axis,
      draft: { ...state.draft, [action.known.axis]: String(action.known.value) },
    }, true);
    case "resolution": {
      const actual = inspectDimensions(action.dimensions).ratio;
      return reconcile({ ...state, dominant: "width", draft: { width: String(action.dimensions.width), height: String(action.dimensions.height), ratioWidth: String(actual.width), ratioHeight: String(actual.height) } }, false);
    }
  }
}
