import { describe, expect, it } from "vitest";
import { filterTopics, getTopicTags, summarizeTopic } from "./library";
import { promptTopics, type PromptTopic } from "./prompts";

const topics = [
  {
    id: "product", title: "产品摄影", kind: "图片", description: "俯拍和人物展示", tags: ["商业摄影"],
    variants: [
      { id: "flat", title: "俯拍平铺", generationMode: "图生图", recommendation: { kind: "models", models: ["Model A"] }, tags: ["自然光"], description: "上传产品图", text: "保留产品包装", publishedAt: "2026-01-01T00:00:00Z" },
      { id: "person", title: "人物持物", generationMode: "文生图", recommendation: { kind: "general" }, tags: ["人像"], description: "人物和产品", text: "手持玻璃瓶", publishedAt: "2026-03-01T00:00:00Z" },
    ],
  },
  {
    id: "icons", title: "图标设计", kind: "图片", description: "简洁图标", tags: ["图标"],
    variants: [{ id: "glass", title: "玻璃图标", generationMode: "文生图", recommendation: { kind: "general" }, tags: ["玻璃"], description: "透明材质", text: "圆润轮廓", publishedAt: "2026-02-01T00:00:00Z" }],
  },
  {
    id: "video", title: "动态产品", kind: "视频", description: "旋转展示", tags: ["商业摄影"],
    variants: [{ id: "rotate", title: "旋转", generationMode: "文生视频", recommendation: { kind: "models", models: ["Model C"] }, tags: ["运镜"], description: "缓慢旋转", text: "稳定镜头", publishedAt: "2026-04-01T00:00:00Z" }],
  },
] as const satisfies readonly PromptTopic[];
const filters = { kind: "图片", query: "", tags: [], sort: "newest" } as const;
const ids = (matches: ReturnType<typeof filterTopics>) => matches.map(match => match.topic.id);

describe("prompt topics", () => {
  it("returns each topic once and sorts by its latest variant", () => {
    expect(ids(filterTopics(topics, filters))).toEqual(["product", "icons"]);
    expect(ids(filterTopics(topics, { ...filters, sort: "oldest" }))).toEqual(["icons", "product"]);
    expect(topics[0].variants[0].id).toBe("flat");
  });

  it("matches topic context while identifying the matching variant", () => {
    const matches = filterTopics(topics, { ...filters, query: "产品摄影 玻璃瓶" });
    expect(ids(matches)).toEqual(["product"]);
    expect(matches[0].variants.map(variant => variant.id)).toEqual(["person"]);
  });

  it.each(["俯拍平铺", "上传产品图", "产品包装", "  MODEL A   图生图 ", "自然光"])("searches variant fields: %s", query => {
    expect(filterTopics(topics, { ...filters, query })[0].variants.map(variant => variant.id)).toEqual(["flat"]);
  });

  it("never combines query terms from different sibling variants", () => {
    expect(filterTopics(topics, { ...filters, query: "Model A 玻璃瓶" })).toEqual([]);
    expect(filterTopics(topics, { ...filters, query: "自然光", tags: ["人像"] })).toEqual([]);
  });

  it("intersects media, query and OR tags, including shared topic tags", () => {
    expect(filterTopics(topics, { ...filters, tags: ["自然光", "人像"] })[0].variants).toHaveLength(2);
    expect(filterTopics(topics, { ...filters, tags: ["商业摄影"], query: "手持" })[0].variants[0].id).toBe("person");
    expect(ids(filterTopics(topics, { ...filters, kind: "视频", tags: ["商业摄影"] }))).toEqual(["video"]);
    expect(filterTopics(topics, { ...filters, tags: ["不存在"] })).toEqual([]);
  });

  it("handles empty inputs and whitespace without hiding variants", () => {
    expect(filterTopics([], filters)).toEqual([]);
    expect(filterTopics(topics, { ...filters, query: " \n " })[0].variants).toHaveLength(2);
  });

  it("aggregates topic metadata independently of filtered matches", () => {
    expect(summarizeTopic(topics[0])).toEqual({ modelLabels: ["通用", "Model A"], modes: ["图生图", "文生图"], count: 2 });
    expect(getTopicTags(topics, "图片")).toEqual(["商业摄影", "自然光", "人像", "图标", "玻璃"]);
    expect(getTopicTags(topics, "视频")).toEqual(["商业摄影", "运镜"]);
  });
});

it("prioritizes a named variant over its mention in the topic summary", () => {
  const match = filterTopics(topics, { ...filters, query: "俯拍 产品摄影" });
  expect(match[0].variants.map(variant => variant.id)).toEqual(["flat"]);
  expect(filterTopics(topics, { ...filters, query: "产品摄影" })[0].variants).toHaveLength(2);
});

it.each([
  ["商业摄影 俯拍平铺", "俯拍平铺"],
  ["自然光 窗边环境人像", "窗边环境人像"],
])("preserves shared topic tags in combined searches: %s", (query, title) => {
  const matches = filterTopics(promptTopics, { ...filters, query });
  expect(matches.flatMap(match => match.variants.map(variant => variant.title))).toEqual([title]);
});

it("applies shared topic tags to every variant even when they also appear in variant content", () => {
  const product = promptTopics.find(topic => topic.id === "product-photography")!;
  const matches = filterTopics([product], { ...filters, query: "商业摄影" });
  expect(matches[0]?.variants.map(variant => variant.id)).toEqual(product.variants.map(variant => variant.id));
});

it("aggregates the general marker and recommended model names without duplicates", () => {
  expect(summarizeTopic(topics[0]).modelLabels).toEqual(["通用", "Model A"]);
  expect(summarizeTopic(topics[1]).modelLabels).toEqual(["通用"]);
  expect(summarizeTopic(topics[2]).modelLabels).toEqual(["Model C"]);
  const mixed: PromptTopic = {
    ...topics[0], kind: "图片",
    variants: [
      ...topics[0].variants,
      { ...topics[0].variants[0], generationMode: "图生图", id: "second", recommendation: { kind: "models", models: ["Model A", "Model B"] } },
    ],
  };
  expect(summarizeTopic(mixed).modelLabels).toEqual(["通用", "Model A", "Model B"]);
});

it("searches recommendations only on the matching variant", () => {
  const general = filterTopics(topics, { ...filters, query: "通用" });
  expect(general.map(match => match.variants.map(variant => variant.id))).toEqual([["person"], ["glass"]]);
  expect(filterTopics(topics, { ...filters, query: "Model A" })[0].variants.map(variant => variant.id)).toEqual(["flat"]);
  expect(filterTopics(topics, { ...filters, query: "通用 Model A" })).toEqual([]);
  expect(filterTopics(topics, { ...filters, query: "Model A 手持" })).toEqual([]);
  expect(filterTopics(topics, { ...filters, query: "通用", tags: ["自然光"] })).toEqual([]);
});
