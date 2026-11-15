import { describe, expect, it } from "vitest";
import { splitTemplateText } from "./content";

describe("prompt template parameters", () => {
  it("marks reusable parameters while preserving all text", () => {
    expect(splitTemplateText("为 [品牌名称] 制作 [产品名称] 海报。" )).toEqual([
      { type: "text", text: "为 " }, { type: "parameter", name: "品牌名称" },
      { type: "text", text: " 制作 " }, { type: "parameter", name: "产品名称" },
      { type: "text", text: " 海报。" },
    ]);
  });
  it("supports repeated and adjacent parameters without dropping punctuation", () => {
    expect(splitTemplateText("[月份][月份]！")).toEqual([
      { type: "parameter", name: "月份" }, { type: "parameter", name: "月份" }, { type: "text", text: "！" },
    ]);
  });
  it("keeps incomplete brackets and HTML literal", () => {
    expect(splitTemplateText("[] [未完成 <b>文字</b>")).toEqual([{ type: "text", text: "[] [未完成 <b>文字</b>" }]);
    expect(splitTemplateText("")).toEqual([]);
  });
});
