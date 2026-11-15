import { expect, test, type Page } from "@playwright/test";
import { promptTopics } from "./prompts";

const product = promptTopics.find(topic => topic.id === "product-photography")!;
const card = (page: Page, title: string) => page.getByRole("region", { name: "提示词库工作区" }).getByRole("article", { name: title, exact: true });
const search = (page: Page) => page.getByRole("searchbox", { name: "搜索提示词" });
const details = (page: Page) => page.getByRole("dialog");

async function choose(page: Page, title: string) {
  await details(page).getByRole("button", { name: /^选择提示词方案：/ }).click();
  await page.getByRole("menuitemradio", { name: title, exact: true }).click();
}
async function tag(page: Page, name: string) {
  const button = page.getByRole("button", { name: `筛选标签：${name}`, exact: true });
  if (!await button.isVisible()) await page.getByRole("button", { name: "更多标签", exact: true }).click();
  await button.click();
}

test.beforeEach(async ({ page }) => { await page.goto("/tools/prompt-library"); });

test("shows topic cards with model recommendations, modes and count", async ({ page }) => {
  const entry = card(page, "产品摄影");
  await expect(entry.getByRole("heading", { name: "产品摄影", exact: true })).toBeVisible();
  await expect(entry).toContainText("人物持物");
  await expect(entry).toContainText(`${product.variants.length} 个提示词`);
  await expect(entry.getByText("文生图", { exact: true })).toBeVisible();
  await expect(entry.getByText("图生图", { exact: true })).toBeVisible();
  await expect(entry.getByText("通用", { exact: true })).toBeVisible();
  await expect(entry.getByText("MiniMax-H3-Image", { exact: true })).toBeVisible();
  await expect(entry.getByRole("list", { name: "标签" })).toContainText("商业摄影");
  await expect(entry.getByRole("group")).toHaveCount(0);
  await expect(entry.getByRole("button", { name: /^复制/ })).toHaveCount(0);
  await expect(entry.getByText("模型：", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "提示词库工作区" }).locator("img, video")).toHaveCount(0);
});

test("selects a variant and copies only its complete text", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await card(page, "产品摄影").getByRole("button", { name: "查看产品摄影提示词" }).click();
  await expect(details(page).getByRole("group", { name: "俯拍平铺提示词" })).toContainText("上传的产品照片");
  await choose(page, "人物持物");
  await expect(details(page).getByText("文生图", { exact: true })).toBeVisible();
  await expect(details(page).getByText("图生图", { exact: true })).toHaveCount(0);
  await expect(details(page).getByText("通用", { exact: true })).toBeVisible();
  await expect(details(page).getByRole("group", { name: "人物持物提示词" })).toContainText("[产品名称]");
  await details(page).getByRole("button", { name: "复制提示词", exact: true }).click();
  const selected = product.variants.find(variant => variant.title === "人物持物")!;
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(selected.text);
  await choose(page, "微距特写");
  await expect(details(page).getByRole("button", { name: "复制提示词", exact: true })).toBeEnabled();
  await expect(details(page).getByRole("group", { name: "人物持物提示词" })).toHaveCount(0);
});

test("search opens the matching variant while keeping sibling variants available", async ({ page }) => {
  await search(page).fill("微距特写 产品摄影");
  const entry = card(page, "产品摄影");
  await expect(entry).toContainText("匹配：微距特写");
  await expect(entry).toContainText(`${product.variants.length} 个提示词`);
  await expect(page.getByLabel("提示词数量")).toHaveText("1 个主题 · 1 个提示词");
  await entry.getByRole("button", { name: "查看产品摄影提示词" }).click();
  await expect(details(page).getByRole("group", { name: "微距特写提示词" })).toBeVisible();
  await choose(page, "俯拍平铺");
  await expect(details(page).getByRole("group", { name: "俯拍平铺提示词" })).toBeVisible();
});

test("does not combine the model or mode of one variant with another's body", async ({ page }) => {
  await search(page).fill("图生图 手指沿包装侧面");
  await expect(page.getByRole("region", { name: "提示词库工作区" }).getByRole("status")).toContainText("没有找到匹配");
  await page.getByRole("button", { name: "清空搜索", exact: true }).click();
  await expect(search(page)).toBeFocused();
  await expect(card(page, "产品摄影")).toBeVisible();
});

test("combines multiple tags with search and clears tag selection on media change", async ({ page }) => {
  await tag(page, "微距摄影");
  await expect(card(page, "产品摄影")).toBeVisible();
  await tag(page, "手绘插画");
  await expect(card(page, "插画风格转换")).toBeVisible();
  await search(page).fill("水彩");
  await expect(card(page, "插画风格转换")).toBeVisible();
  await expect(card(page, "产品摄影")).toHaveCount(0);
  await page.getByRole("button", { name: "视频提示词", exact: true }).click();
  await expect(search(page)).toHaveValue("水彩");
  await expect(page.getByRole("button", { name: "全部标签", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("switches images and videos while preserving the query and correct topic totals", async ({ page }) => {
  const imageTopics = promptTopics.filter(topic => topic.kind === "图片");
  await expect(page.getByLabel("提示词数量")).toHaveText(`${imageTopics.length} 个主题 · ${imageTopics.reduce((n, topic) => n + topic.variants.length, 0)} 个提示词`);
  await search(page).fill("产品");
  await page.getByRole("button", { name: "视频提示词", exact: true }).click();
  await expect(search(page)).toHaveValue("产品");
  await expect(card(page, "产品广告")).toBeVisible();
  await page.getByRole("button", { name: "清空搜索", exact: true }).click();
  await expect(card(page, "旅行与自然")).toBeVisible();
  await expect(card(page, "产品摄影")).toHaveCount(0);
});

test("preserves sort selection across search and media changes", async ({ page }) => {
  await page.getByRole("button", { name: "提示词排序：最新", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "最早", exact: true }).click();
  await search(page).fill("图标");
  await expect(card(page, "图标设计")).toBeVisible();
  await page.getByRole("button", { name: "视频提示词", exact: true }).click();
  await expect(page.getByRole("button", { name: "提示词排序：最早", exact: true })).toBeVisible();
});

test("restores keyboard focus after closing and resets the selected variant when reopening", async ({ page }) => {
  const trigger = card(page, "产品摄影").getByRole("button", { name: "查看产品摄影提示词" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await choose(page, "生活场景");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(details(page).getByRole("group", { name: "俯拍平铺提示词" })).toBeVisible();
});

test("offers retry and readable text when clipboard access fails", async ({ page }) => {
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("Denied"); } } }));
  await card(page, "产品摄影").click();
  await details(page).getByRole("button", { name: "复制提示词", exact: true }).click();
  await expect(details(page).getByRole("status")).toContainText("复制失败");
  await expect(details(page).getByRole("group", { name: "俯拍平铺提示词" })).toBeVisible();
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => {} } }));
  await details(page).getByRole("button", { name: "复制提示词", exact: true }).click();
  await expect(details(page).getByRole("button", { name: "已复制", exact: true })).toBeVisible();
  await expect(details(page).getByRole("status")).not.toContainText("失败");
});

test("ignores an obsolete clipboard result after choosing a different variant", async ({ page }) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => new Promise<void>((_, reject) => {
      (window as unknown as { rejectCopy: () => void }).rejectCopy = () => reject(new Error("Denied"));
    }) } });
  });
  await card(page, "产品摄影").click();
  await details(page).getByRole("button", { name: "复制提示词", exact: true }).click();
  await expect(details(page).getByRole("button", { name: "复制中…", exact: true })).toBeDisabled();
  await choose(page, "微距特写");
  await page.evaluate(() => (window as unknown as { rejectCopy: () => void }).rejectCopy());
  await expect(details(page).getByRole("status")).not.toContainText("失败");
  await expect(details(page).getByRole("button", { name: "复制提示词", exact: true })).toBeEnabled();
});

test("keeps the selector and copy action accessible with long content on a narrow dark screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await page.getByRole("button", { name: "视频提示词", exact: true }).click();
  await card(page, "超现实短片").click();
  await choose(page, "发光球体穿越");
  const body = details(page).getByRole("region", { name: "提示词详情内容" });
  await body.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect(details(page).getByRole("button", { name: /^选择提示词方案：/ })).toBeInViewport();
  await expect(details(page).getByRole("button", { name: "复制提示词", exact: true })).toBeInViewport();
  await expect(details(page).getByRole("button", { name: "关闭提示词详情", exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("provides equal-height cards across one, two and three columns", async ({ page }) => {
  const entries = page.getByRole("region", { name: "提示词库工作区" }).getByRole("article");
  await expect(entries).toHaveCount(promptTopics.filter(topic => topic.kind === "图片").length);
  for (const [width, columns] of [[390, 1], [1024, 2], [1440, 3]]) {
    await page.setViewportSize({ width, height: 1000 });
    const boxes = await entries.evaluateAll(nodes => nodes.map(node => {
      const box = node.getBoundingClientRect();
      return { y: box.y, width: box.width, height: box.height };
    }));
    const row = boxes.filter(box => Math.abs(box.y - boxes[0].y) < 1);
    expect(row).toHaveLength(columns);
    row.forEach(box => { expect(box.width).toBeCloseTo(row[0].width, 0); expect(box.height).toBeCloseTo(row[0].height, 0); });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("appends overflow tag selections without moving the default tags", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1000 });
  const group = page.getByRole("group", { name: "标签筛选" });
  const before = await group.getByRole("button", { name: /^筛选标签：/ }).allTextContents();
  await group.getByRole("button", { name: "更多标签", exact: true }).click();
  const extra = group.getByRole("button", { name: "筛选标签：三视图", exact: true });
  await extra.click();
  await group.getByRole("button", { name: "收起标签", exact: true }).click();
  await expect(extra).toBeVisible();
  await expect(extra).toHaveAttribute("aria-pressed", "true");
  const after = await group.getByRole("button", { name: /^筛选标签：/ }).allTextContents();
  expect(after.slice(0, before.length)).toEqual(before);
});

test("preserves tag focus when resizing moves it between rows", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 844 });
  const chip = page.getByRole("button", { name: "筛选标签：材质表现", exact: true });
  const first = page.getByRole("button", { name: "全部标签", exact: true });
  const row = async () => {
    const [chipBox, firstBox] = await Promise.all([chip.boundingBox(), first.boundingBox()]);
    if (!chipBox || !firstBox) return null;
    return Math.abs(chipBox.y - firstBox.y) < 1 ? "first" : "second";
  };
  await expect.poll(row).toBe("first");
  await chip.focus();
  for (const [width, expectedRow] of [[390, "second"], [1024, "first"]] as const) {
    await page.setViewportSize({ width, height: 844 });
    await expect(chip).toBeVisible();
    await expect.poll(row).toBe(expectedRow);
    await expect(chip).toBeFocused();
  }
});

test("keeps focus in the viewport after selecting a tag from the bottom of the expanded list", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.getByRole("button", { name: "更多标签", exact: true }).click();
  const chip = page.getByRole("button", { name: "筛选标签：版式保留", exact: true });
  await chip.scrollIntoViewIfNeeded();
  await chip.focus();
  await expect(chip).toBeInViewport();
  await page.keyboard.press("Space");
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(chip).toBeFocused();
  await expect(chip).toBeInViewport();
});

test("moves focus to more when a focused tag becomes hidden after resizing", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 844 });
  const chip = page.getByRole("button", { name: "筛选标签：家具设计", exact: true });
  await chip.focus();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(chip).toBeHidden();
  await expect(page.getByRole("button", { name: "更多标签", exact: true })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(chip).toBeVisible();
});

test("shows how many selected tags are hidden without moving focus from search", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const group = page.getByRole("group", { name: "标签筛选" });
  const more = group.getByRole("button", { name: "更多标签", exact: true });
  await expect(more).toBeVisible();
  const defaults = await group.getByRole("button", { name: /^筛选标签：/ }).allTextContents();
  await more.click();
  const tags = await group.getByRole("button", { name: /^筛选标签：/ }).allTextContents();
  const extras = tags.filter(tag => !defaults.includes(tag)).slice(0, 8);
  expect(extras).toHaveLength(8);
  for (const tag of extras) await group.getByRole("button", { name: `筛选标签：${tag}`, exact: true }).click();
  await group.getByRole("button", { name: "收起标签", exact: true }).click();
  const visibleCount = await group.locator('button[aria-pressed="true"]:visible').count();
  const hiddenCount = extras.length - visibleCount;
  expect(hiddenCount).toBeGreaterThan(0);
  await expect(more).toHaveAccessibleDescription(`另有 ${hiddenCount} 个已选标签，展开查看`);
  await expect(more.getByText(String(hiddenCount), { exact: true })).toBeVisible();
  await search(page).focus();
  await page.setViewportSize({ width: 1024, height: 844 });
  await expect(search(page)).toBeFocused();
  await group.getByRole("button", { name: "全部标签", exact: true }).click();
  await expect(more).not.toHaveAttribute("aria-describedby");
});

test("keeps general and model recommendations tied to the selected variant", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await search(page).fill("通用 产品摄影");
  const entry = card(page, "产品摄影");
  await expect(entry.getByText("通用", { exact: true })).toBeVisible();
  await expect(entry.getByText("MiniMax-H3-Image", { exact: true })).toBeVisible();
  await entry.click();
  await expect(details(page).getByText("通用", { exact: true })).toBeVisible();
  await choose(page, "双参考图场景合成");
  await expect(details(page).getByText("通用", { exact: true })).toHaveCount(0);
  await expect(details(page).getByText("MiniMax-H3-Image", { exact: true })).toBeVisible();
  await details(page).getByRole("button", { name: "复制提示词", exact: true }).click();
  const selected = product.variants.find(variant => variant.title === "双参考图场景合成")!;
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(selected.text);
  await choose(page, "人物持物");
  await expect(details(page).getByText("通用", { exact: true })).toBeVisible();
  await expect(details(page).getByText("MiniMax-H3-Image", { exact: true })).toHaveCount(0);
  await details(page).getByRole("button", { name: "关闭提示词详情", exact: true }).click();
  await search(page).fill("MiniMax-H3-Image");
  await expect(page.getByLabel("提示词数量")).toHaveText("1 个主题 · 1 个提示词");
  await entry.click();
  await expect(details(page).getByRole("group", { name: "双参考图场景合成提示词" })).toBeVisible();
  await details(page).getByRole("button", { name: "关闭提示词详情", exact: true }).click();
  await search(page).fill("Qwen-Image-2.1 透明背景立体图标");
  await card(page, "图标设计").click();
  await expect(details(page).getByRole("group", { name: "透明背景立体图标提示词" })).toBeVisible();
});

test("shows the recommended models for each poster variant", async ({ page }) => {
  const entry = card(page, "品牌海报");
  await expect(entry.getByText("GPT Image 2.6 Sunburst", { exact: true })).toBeVisible();
  await expect(entry.getByText("Qwen-Image-2.1", { exact: true })).toBeVisible();
  await entry.click();
  for (const [title, model] of [["人物饮品广告", "GPT Image 2.6 Sunburst"], ["极简产品海报", "GPT Image 2.6 Sunburst"], ["中文活动海报", "Qwen-Image-2.1"]]) {
    await choose(page, title);
    await expect(details(page).getByText(model, { exact: true })).toBeVisible();
    await expect(details(page).getByText("通用", { exact: true })).toHaveCount(0);
  }
});
