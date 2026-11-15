import { describe, expect, it } from "vitest";
import { appendRequirement, buildPrompt, getRequirementPresets, tasks, type PromptInput } from "./prompts";
const input: PromptInput = { context: "一位修表师发现手表可以倒转十秒。", style: "二维动画", format: "9:16", detail: "保留怀表作为辨识特征" };
describe("drama prompts", () => {
  it("requires actual creative context", () => {
    expect(buildPrompt("character-sheet", { ...input, context: " \n " })).toBe("");
  });
  it.each(["character-sheet", "expressions", "wardrobe", "location", "location-views", "lighting", "breakdown", "shot-image", "shot-video", "character"] as const)("builds a focused %s task retaining user constraints", id => {
    const result = buildPrompt(id, input);
    expect(result).toContain(input.context);
    expect(result).toContain(input.detail);
    expect(result).toContain(input.style);
    expect(result).toContain(tasks.find(t => t.id === id)!.instruction);
    expect(result).not.toContain("undefined");
  });
  it("uses sheet-specific framing rather than a project video ratio", () => {
    const result = buildPrompt("character-sheet", input);
    expect(result).toContain("横向排列");
    expect(result).not.toContain("9:16");
    expect(buildPrompt("shot-video", input)).toContain("9:16");
  });
  it("asks AI for structured scene and shot proposals", () => {
    const result = buildPrompt("breakdown", input);
    expect(result).toContain("镜头表");
    expect(result).toContain("建议");
  });
  it("omits blank optional fields and keeps multilingual content intact", () => {
    const result = buildPrompt("shot-image", { context: "修表师 🤚🏾 ئۇيغۇرچە", style: "", format: "", detail: "" });
    expect(result).toContain("修表师 🤚🏾 ئۇيغۇرچە");
    expect(result).not.toContain("视觉风格：");
    expect(result).not.toContain("补充要求：");
  });
});

describe("editable requirement candidates", () => {
  it("appends a candidate without replacing authored text", () => {
    expect(appendRequirement("保留蓝色围巾", "保持角色外貌一致。")).toBe("保留蓝色围巾\n保持角色外貌一致。");
  });
  it("does not append duplicate requirements", () => {
    const detail = "保留蓝色围巾\n保持角色外貌一致。";
    expect(appendRequirement(detail, "保持角色外貌一致。")).toBe(detail);
    expect(appendRequirement("", "保持角色外貌一致。")).toBe("保持角色外貌一致。");
  });
  it("offers candidates appropriate to the task", () => {
    expect(getRequirementPresets("character-sheet").map(p => p.label)).not.toContain("连续运镜");
    expect(getRequirementPresets("shot-video").map(p => p.label)).toContain("连续运镜");
  });
});

describe("tags in editable requirements", () => {
  it("combines a chosen tag and authored requirements in one editable value", () => {
    const detail = appendRequirement(input.detail, "拟人化");
    expect(buildPrompt("character-sheet", { ...input, detail })).toContain(`补充要求：\n${input.detail}\n拟人化`);
    expect(appendRequirement(detail, "拟人化")).toBe(detail);
  });
});

describe("explicit requirements override task defaults", () => {
  it("treats the three-view arrangement as a default rather than a fixed constraint", () => {
    const result = buildPrompt("character-sheet", { ...input, detail: "三视图纵向排列，使用深色背景。" });
    expect(result).toContain("未指定排版时，横向排列");
    expect(result).toContain("执行优先级：补充要求 > 明确设置的视觉风格和画幅 > 创作设定 > 默认方案");
    expect(result).toContain("三视图纵向排列，使用深色背景。");
  });
  it("keeps custom scene angles and resolves explicit instructions ahead of defaults", () => {
    const result = buildPrompt("location-views", { ...input, detail: "只制作俯视与侧面两个视角。" });
    expect(result).toContain("未指定视角时");
    expect(result).toContain("创作设定 > 默认方案");
    expect(result).toContain("只制作俯视与侧面两个视角。");
  });
});

describe("field priorities and compatible helper instructions", () => {
  it("keeps an unspecified frame as a conditional default", () => {
    const result = buildPrompt("shot-video", { ...input, context: "制作16:9横屏车站镜头。", format: "", detail: "" });
    expect(result).toContain("未指定画幅时，使用9:16");
    expect(result).not.toContain("\n\n画幅：9:16");
    expect(result).toContain("制作16:9横屏车站镜头。");
  });
  it("distinguishes explicit frame settings and supplementary overrides", () => {
    const result = buildPrompt("shot-video", { ...input, format: "9:16", detail: "画幅使用16:9。" });
    expect(result).toContain("明确设置的视觉风格和画幅 > 创作设定");
    expect(result).toContain("补充要求 > 明确设置的视觉风格和画幅");
    expect(result).toContain("画幅：9:16");
    expect(result).toContain("画幅使用16:9。");
    expect(result).not.toContain("未指定画幅时，使用9:16");
  });
  it("does not apply default framing to a three-view sheet", () => {
    expect(buildPrompt("character-sheet", { ...input, format: "" })).not.toContain("9:16");
  });
  it("makes motion and subtle expression helpers conditional without discarding authored text", () => {
    const motion = getRequirementPresets("shot-video").find(p => p.label === "连续运镜")!;
    const subtle = getRequirementPresets("expressions").find(p => p.label === "微表情")!;
    expect(motion.text).toContain("需要运镜时");
    expect(motion.text).toContain("固定机位时保持摄影机静止");
    expect(subtle.text).toContain("需要细腻表演时");
    expect(subtle.text).not.toContain("避免夸张");
    expect(buildPrompt("shot-video", { ...input, detail: appendRequirement("固定机位", motion.text) })).toContain("固定机位\n");
    expect(buildPrompt("expressions", { ...input, detail: appendRequirement("夸张表情", subtle.text) })).toContain("夸张表情\n");
  });
});

describe("expanded creative tasks", () => {
  it.each([
    ["character-pose", "动作姿态", "重心"],
    ["interaction", "多人互动", "道具归属"],
    ["prop", "道具", "材质"],
    ["keyframes", "首尾帧", "两张独立图像"],
    ["continuity", "接续", "接续建议"],
  ] as const)("provides a focused %s task with matching suggestions", (id, label, keyword) => {
    const task = tasks.find(task => task.id === id);
    expect(task?.label).toBe(label);
    const result = buildPrompt(id, input);
    expect(result).toContain(keyword);
    expect(result).toContain(input.context);
    expect(getRequirementPresets(id).length).toBeGreaterThan(0);
  });
  it("requests static endpoints and textual continuity rather than generating a video", () => {
    expect(buildPrompt("keyframes", input)).toContain("不是视频");
    expect(buildPrompt("keyframes", input)).toContain("画幅：9:16");
    const result = buildPrompt("continuity", input);
    expect(result).not.toContain("不额外添加字幕");
    expect(result).not.toContain("画幅：");
  });
});
