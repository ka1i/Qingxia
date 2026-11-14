import { expect, test, type Page } from "@playwright/test";

function workspace(page: Page) {
  return {
    width: page.getByRole("textbox", { name: "宽度（px）", exact: true }),
    height: page.getByRole("textbox", { name: "高度（px）", exact: true }),
    ratioWidth: page.getByRole("textbox", { name: "比例宽", exact: true }),
    ratioHeight: page.getByRole("textbox", { name: "比例高", exact: true }),
    scaled: page.getByRole("status", { name: "缩放结果", exact: true }),
    result: page.getByRole("region", { name: "计算结果", exact: true }),
    preview: page.getByRole("img", { name: "尺寸预览", exact: true }),
    lock: page.getByRole("button", { name: /^锁定比例，/ }),
    factor: page.getByRole("combobox", { name: "缩放倍数", exact: true }),
  };
}

test.beforeEach(async ({ page }) => { await page.goto("/tools/aspect"); });

test("unified dimensions preserve target ratio through rounded edits on both axes", async ({ page }) => {
  const w = workspace(page);
  await expect(w.lock).toHaveAttribute("aria-pressed", "true");
  await expect(w.preview).toHaveAccessibleDescription(/1920 × 1080/);
  const summary = page.getByRole("region", { name: "实时预览", exact: true });
  await expect(summary.locator("span").filter({ hasText: /^16:9$/ })).toBeVisible();
  await expect(summary.getByText(/目标比例/).filter({ visible: true })).toHaveCount(0);
  await expect(summary.getByText(/原始/)).toHaveCount(0);
  await expect(summary.getByRole("button", { name: "复制缩放结果", exact: true })).toHaveCount(0);
  await w.width.fill("1000");
  await expect(w.height).toHaveValue("563");
  await expect(w.ratioWidth).toHaveValue("16");
  await expect(summary.getByText("16:9 ≈ 1000:563", { exact: true })).toBeVisible();
  await expect(w.result).toContainText("1000:563");
  await w.height.fill("1080");
  await expect(w.width).toHaveValue("1920");
  await expect(w.result).toContainText("2,073,600");
  await expect(w.result).toContainText("2.0736");
});

test("free editing, relocking, presets and swapping use one coherent workspace", async ({ page }) => {
  const w = workspace(page);
  await expect(w.lock).toHaveAccessibleName("锁定比例，比例已锁定");
  await w.lock.click();
  await expect(w.lock).toHaveAccessibleName("锁定比例，自由调整");
  await w.width.fill("1000");
  await expect(w.height).toHaveValue("1080");
  await expect(w.ratioWidth).toHaveValue("25");
  await expect(w.ratioHeight).toHaveValue("27");
  await w.lock.click();
  await w.width.fill("2000");
  await expect(w.height).toHaveValue("2160");
  await page.getByRole("button", { name: "应用比例 9:16", exact: true }).click();
  await expect(w.height).toHaveValue("3556");
  await page.getByRole("button", { name: "交换宽高", exact: true }).click();
  await expect(w.width).toHaveValue("3556");
  await expect(w.height).toHaveValue("2000");
  await expect(w.ratioWidth).toHaveValue("16");
});

test("decimal custom proportions use exact arithmetic and retain the last edited side", async ({ page }) => {
  const w = workspace(page);
  await w.height.fill("1000");
  await page.getByRole("button", { name: "应用比例 2.39:1", exact: true }).click();
  await expect(w.width).toHaveValue("2390");
  await expect(w.height).toHaveValue("1000");
  await w.ratioWidth.fill("1.5");
  await w.ratioHeight.fill(".5");
  await expect(w.width).toHaveValue("3000");
});

test("incomplete inputs preserve a marked preview while current results and copying pause", async ({ page }) => {
  const w = workspace(page);
  await w.width.fill("");
  await expect(w.width).toHaveValue("");
  await expect(page.getByText("上次有效结果", { exact: true })).toBeVisible();
  await expect(w.preview).toHaveAccessibleDescription(/上次有效结果.*1920 × 1080/);
  await expect(page.getByRole("button", { name: "复制尺寸", exact: true })).toBeDisabled();
  await expect(w.scaled).toHaveText("—");
  await w.width.fill("1000");
  await expect(w.height).toHaveValue("563");
  await w.ratioWidth.fill("2.");
  await expect(page.getByRole("button", { name: "复制尺寸", exact: true })).toBeDisabled();
  await expect(w.ratioWidth).not.toHaveAttribute("aria-invalid", "true");
  await w.ratioWidth.fill("2.39");
  await expect(w.height).toHaveValue("3766");
});

test("invalid fields are isolated and recover without losing user drafts", async ({ page }) => {
  const w = workspace(page);
  await w.ratioWidth.fill("0");
  await expect(w.ratioWidth).toHaveAttribute("aria-invalid", "true");
  await expect(w.ratioWidth).toHaveAccessibleDescription(/大于 0/);
  await expect(w.ratioHeight).not.toHaveAttribute("aria-invalid", "true");
  await expect(w.width).not.toHaveAttribute("aria-invalid", "true");
  await w.ratioWidth.fill("16");
  await w.width.fill("-1");
  await expect(w.width).toHaveAttribute("aria-invalid", "true");
  await expect(w.height).not.toHaveAttribute("aria-invalid", "true");
  await expect(w.lock).toBeDisabled();
  await w.width.fill("1920");
  await expect(page.getByRole("button", { name: "复制尺寸", exact: true })).toBeEnabled();
});

test("decimal scaling uses source dimensions and recovers independently", async ({ page }) => {
  const w = workspace(page);
  await page.getByRole("button", { name: "选择缩放倍数", exact: true }).click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await w.factor.fill(".5");
  await page.keyboard.press("Escape");
  await expect(w.scaled).toHaveText("960 × 540 px");
  await expect(w.factor).not.toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "选择缩放倍数", exact: true }).click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("option", { name: "3×", exact: true }).click();
  await expect(w.scaled).toHaveText("5760 × 3240 px");
  await expect(w.width).toHaveValue("1920");
  await page.getByRole("button", { name: "选择缩放倍数", exact: true }).click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await w.factor.fill("-1");
  await expect(w.factor).toHaveAttribute("aria-invalid", "true");
  await page.keyboard.press("Escape");
  for (const field of [w.width, w.height]) await expect(field).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: "复制尺寸", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "重置尺寸与比例", exact: true }).click();
  await expect(w.scaled).toHaveText("1920 × 1080 px");
});

test("subpixel and unsafe calculations report general errors without marking valid fields", async ({ page }) => {
  const w = workspace(page);
  await w.lock.click();
  await w.width.fill("1000");
  await w.height.fill("1");
  await page.getByRole("button", { name: "选择缩放倍数", exact: true }).click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await w.factor.fill(".001");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("article").getByRole("alert")).toContainText("1 像素");
  for (const field of [w.width, w.height, w.factor]) await expect(field).not.toHaveAttribute("aria-invalid", "true");
  await w.factor.fill("1");
  await page.keyboard.press("Escape");
  await w.width.fill("9007199254740991");
  await expect(w.result).toContainText("9,007,199,254.740991");
  await w.height.fill("2");
  await expect(page.getByRole("article").getByRole("alert")).toContainText("精确");
  await expect(w.scaled).toHaveText("—");
});

test("copy actions export current dimensions, actual ratio and CSS with accessible feedback", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const w = workspace(page);
  for (const [label, text] of [["尺寸", "1920 × 1080"], ["比例", "16:9"], ["CSS", "aspect-ratio: 16 / 9;"]]) {
    await page.getByRole("button", { name: `复制${label}`, exact: true }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(text);
    await expect(page.getByRole("button", { name: `已复制${label}`, exact: true })).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: `已复制${label}` })).toHaveCount(1);
  }
  await w.width.fill("1000");
  await expect(page.getByRole("button", { name: "复制比例", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "复制比例", exact: true }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("1000:563");
  await page.getByRole("button", { name: "选择缩放倍数", exact: true }).click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("option", { name: "2×", exact: true }).click();
  await page.getByRole("button", { name: "复制缩放结果", exact: true }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("2000 × 1126");
});

test("denied and stale clipboard completions preserve results and reset feedback", async ({ page }) => {
  const w = workspace(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("Denied"); } } });
  });
  await page.getByRole("button", { name: "复制尺寸", exact: true }).click();
  await expect(page.getByRole("article").getByRole("alert")).toContainText("复制失败");
  await expect(w.width).toHaveValue("1920");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => new Promise<void>(resolve => window.addEventListener("finish-copy", () => resolve(), { once: true })) } });
  });
  await page.getByRole("button", { name: "复制尺寸", exact: true }).click();
  await w.width.fill("1000");
  await page.evaluate(() => window.dispatchEvent(new Event("finish-copy")));
  await expect(page.getByRole("button", { name: "复制尺寸", exact: true })).toBeEnabled();
  await expect(page.getByRole("button", { name: "已复制尺寸", exact: true })).toHaveCount(0);
});

test("resolution presets synchronize the target and keyboard reset restores the workspace", async ({ page }) => {
  const w = workspace(page);
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  await page.getByRole("radio", { name: "全部规格", exact: true }).check();
  const options = page.getByRole("group", { name: "分辨率选项", exact: true });
  await expect(options.getByRole("button", { name: "应用 DCI 2K", exact: true })).toContainText("2048 × 1080");
  await options.getByRole("button", { name: "应用 DCI 2K", exact: true }).click();
  await expect(w.width).toHaveValue("2048");
  await expect(w.ratioWidth).toHaveValue("256");
  await expect(w.ratioHeight).toHaveValue("135");
  await page.getByRole("button", { name: "重置尺寸与比例", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(w.width).toHaveValue("1920");
  await expect(w.width).toBeFocused();
});

test("extreme proportions and 200 percent text do not cause page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  const w = workspace(page);
  await w.lock.click();
  await w.width.fill("9007199254740991");
  await w.height.fill("1");
  for (const fontSize of [16, 24, 32]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, fontSize);
    await expect(w.preview).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("resolution choices follow the target ratio and highlights exact current dimensions", async ({ page }) => {
  const w = workspace(page);
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  const options = page.getByRole("group", { name: "分辨率选项", exact: true });
  await expect(page.getByRole("radio", { name: "当前比例", exact: true })).toBeChecked();
  await expect(options.getByRole("button")).toHaveCount(5);
  await expect(options.getByRole("button", { name: "应用 Full HD", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(options).not.toContainText("DCI");
  await page.keyboard.press("Escape");
  await w.width.fill("1000");
  await expect(w.height).toHaveValue("563");
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  await expect(options.getByRole("button")).toHaveCount(5);
  await expect(options.getByRole("button", { pressed: true })).toHaveCount(0);
  await options.getByRole("button", { name: "应用 QHD", exact: true }).click();
  await expect(w.width).toHaveValue("2560");
  await expect(w.height).toHaveValue("1440");
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  await expect(options.getByRole("button", { name: "应用 QHD", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("calculated reference application preserves decimal targets, focus and subsequent accuracy", async ({ page }) => {
  const w = workspace(page);
  await page.getByRole("button", { name: "应用比例 2.39:1", exact: true }).click();
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  const options = page.getByRole("group", { name: "分辨率选项", exact: true });
  await expect(options).not.toContainText("UHD");
  const apply = options.getByRole("button", { name: "应用推算尺寸 2581 × 1080", exact: true });
  await expect(apply).toBeEnabled();
  await apply.click();
  await expect(w.width).toHaveValue("2581");
  await expect(w.height).toHaveValue("1080");
  await expect(w.ratioWidth).toHaveValue("2.39");
  await expect(w.ratioHeight).toHaveValue("1");
  await expect(page.getByRole("button", { name: "选择分辨率预设", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  await expect(apply).toHaveAttribute("aria-pressed", "true");
  await expect(options.getByRole("button")).toHaveCount(7);
  await page.keyboard.press("Escape");
  await w.height.fill("1000");
  await expect(w.width).toHaveValue("2390");
});

test("portrait references and all-specification keyboard navigation synchronize ratio controls", async ({ page }) => {
  const w = workspace(page);
  await page.getByRole("button", { name: "应用比例 9:16", exact: true }).click();
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  const options = page.getByRole("group", { name: "分辨率选项", exact: true });
  await options.getByRole("button", { name: "应用 Full HD", exact: true }).click();
  await expect(w.width).toHaveValue("1080");
  await expect(w.height).toHaveValue("1920");
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  await page.getByRole("radio", { name: "当前比例", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "全部规格", exact: true })).toBeChecked();
  await expect(options.getByRole("button")).toHaveCount(7);
  await options.getByRole("button", { name: "应用 DCI 4K", exact: true }).click();
  await expect(w.width).toHaveValue("2160");
  await expect(w.height).toHaveValue("4096");
  await expect(w.ratioWidth).toHaveValue("135");
  await expect(w.ratioHeight).toHaveValue("256");
  await expect(page.getByRole("button", { name: "应用比例 16:9", exact: true })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  await page.getByRole("radio", { name: "当前比例", exact: true }).check();
  await expect(options.getByRole("button")).toHaveCount(2);
  await expect(options).toContainText("DCI 2K");
  await expect(options).not.toContainText("UHD");
});

test("invalid ratio drafts never leave stale reference rows and all presets can recover", async ({ page }) => {
  const w = workspace(page);
  await w.ratioWidth.fill("");
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  await expect(page.getByRole("group", { name: "分辨率选项", exact: true })).toHaveCount(0);
  await expect(page.getByText("请补全有效比例，或查看全部规格。", { exact: true })).toBeVisible();
  await page.getByRole("radio", { name: "全部规格", exact: true }).check();
  await page.getByRole("button", { name: "应用 HD", exact: true }).click();
  await expect(w.width).toHaveValue("1280");
  await expect(w.ratioWidth).toHaveValue("16");
  await page.getByRole("button", { name: "应用比例 9:16", exact: true }).click();
  await w.width.fill("-1");
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  await page.getByRole("radio", { name: "当前比例", exact: true }).check();
  await page.getByRole("button", { name: "应用 Full HD", exact: true }).click();
  await expect(w.width).toHaveValue("1080");
  await expect(w.height).toHaveValue("1920");
  await expect(page.getByRole("button", { name: "复制尺寸", exact: true })).toBeEnabled();
});

test("resolution choices and range controls remain readable with enlarged text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.getByRole("button", { name: "选择分辨率预设", exact: true }).click();
  for (const fontSize of [16, 24, 32]) {
    await page.evaluate(size => { document.documentElement.style.fontSize = `${size}px`; }, fontSize);
    for (const view of ["当前比例", "全部规格"]) {
      await page.getByRole("radio", { name: view, exact: true }).check();
      await expect(page.getByRole("group", { name: "分辨率选项", exact: true })).toBeVisible();
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const fullHD = page.getByRole("group", { name: "分辨率选项", exact: true }).getByRole("button", { name: "应用 Full HD", exact: true }).getByText("1920 × 1080", { exact: true });
      await expect.poll(() => fullHD.evaluate(cell => {
        const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const start = node.textContent?.indexOf("1920") ?? -1;
          if (start < 0) continue;
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, start + 4);
          return range.getClientRects().length;
        }
        return 0;
      })).toBe(1);
    }
  }
});


test("integrated resolution picker shares manual fields and restores trigger focus", async ({ page }) => {
  const w = workspace(page);
  const picker = page.getByRole("button", { name: "选择分辨率预设", exact: true });
  await expect(picker).toContainText("Full HD");
  await expect(page.getByRole("group", { name: "分辨率选项", exact: true })).toHaveCount(0);
  await w.width.fill("1000");
  await expect(picker).toContainText("自定义");
  await picker.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "应用 QHD", exact: true }).click();
  await expect(w.width).toHaveValue("2560");
  await expect(w.height).toHaveValue("1440");
  await expect(picker).toContainText("QHD");
  await expect(picker).toBeFocused();
  await expect(page.getByRole("group", { name: "分辨率选项", exact: true })).toHaveCount(0);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(picker).toBeFocused();
});


test("manual portrait dimensions and rotated presets retain named resolution recognition", async ({ page }) => {
  const w = workspace(page);
  const picker = page.getByRole("button", { name: "选择分辨率预设", exact: true });
  await w.lock.click();
  await w.width.fill("1080");
  await w.height.fill("1920");
  await expect(picker).toContainText("Full HD · 竖屏");
  await picker.click();
  const options = page.getByRole("group", { name: "分辨率选项", exact: true });
  await expect(options.getByRole("button")).toHaveCount(5);
  await expect(options).not.toContainText("推算");
  await expect(options.getByRole("button", { name: "应用 Full HD", exact: true })).toHaveAttribute("aria-pressed", "true");
  await options.getByRole("button", { name: "应用 HD", exact: true }).click();
  await expect(w.width).toHaveValue("720");
  await expect(w.height).toHaveValue("1280");
  await expect(picker).toContainText("HD · 竖屏");
  await picker.click();
  await page.getByRole("radio", { name: "全部规格", exact: true }).check();
  await expect(options.getByRole("button", { name: "应用 UHD 4K", exact: true })).toContainText("2160 × 3840");
  await options.getByRole("button", { name: "应用 UHD 4K", exact: true }).click();
  await expect(w.width).toHaveValue("2160");
  await expect(w.height).toHaveValue("3840");
  await expect(w.lock).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "交换宽高", exact: true }).click();
  await expect(picker).toContainText("UHD 4K");
  await expect(picker).not.toContainText("竖屏");
  await expect(w.width).toHaveValue("3840");
  await expect(w.height).toHaveValue("2160");
  await w.width.fill("3839");
  await expect(picker).toContainText("自定义");
});

test("opening resolution presets does not move fields or following content", async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 1000 });
    const w = workspace(page);
    const picker = page.getByRole("button", { name: "选择分辨率预设", exact: true });
    await picker.scrollIntoViewIfNeeded();
    const before = await Promise.all([w.width.boundingBox(), w.result.boundingBox()]);
    await picker.click();
    await expect(page.getByRole("dialog", { name: "选择分辨率", exact: true })).toBeVisible();
    await page.evaluate(async () => {
      await Promise.allSettled(document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished));
    });
    const after = await Promise.all([w.width.boundingBox(), w.result.boundingBox()]);
    for (let index = 0; index < before.length; index++) {
      expect(after[index]?.y).toBe(before[index]?.y);
    }
    await page.keyboard.press("Escape");
    await expect(picker).toBeFocused();
  }
});


test("inline scaling presets preserve the original dimensions", async ({ page }) => {
  const w = workspace(page);
  await expect(page.getByRole("region", { name: "实时预览", exact: true }).getByRole("status", { name: "缩放结果", exact: true })).toHaveText("1920 × 1080 px");
  await expect(page.getByRole("region", { name: "尺寸与比例", exact: true }).getByRole("status", { name: "缩放结果", exact: true })).toHaveCount(0);
  const picker = page.getByRole("button", { name: "选择缩放倍数", exact: true });
  await expect(w.factor).toHaveValue("1");
  await picker.click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("option", { name: "2×", exact: true }).click();
  await expect(w.factor).toHaveValue("2");
  await expect(w.scaled).toHaveText("3840 × 2160 px");
  await expect(w.width).toHaveValue("1920");
  await expect(w.height).toHaveValue("1080");
  await expect(w.factor).toBeFocused();
  const before = await w.width.boundingBox();
  await picker.click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await page.evaluate(async () => {
    await Promise.allSettled(document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished));
  });
  const visibleWidth = page.getByRole("textbox", { name: "宽度（px）", exact: true, includeHidden: true });
  expect((await visibleWidth.boundingBox())?.y).toBe(before?.y);
  await expect(visibleWidth).toHaveJSProperty("value", "1920");
  await w.factor.fill("-1");
  await expect(w.factor).toHaveAttribute("aria-invalid", "true");
  await page.keyboard.press("Escape");
  await expect(w.scaled).toHaveText("—");
  await expect(w.factor).toHaveAttribute("aria-invalid", "true");
  await expect(w.width).toHaveValue("1920");
  await picker.click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await w.factor.fill(".5");
  await page.keyboard.press("Escape");
  await expect(w.scaled).toHaveText("960 × 540 px");
  await expect(w.factor).not.toHaveAttribute("aria-invalid", "true");
  await w.width.fill("1000");
  await page.getByRole("button", { name: "重置尺寸与比例", exact: true }).click();
  await expect(w.width).toHaveValue("1920");
  await expect(w.height).toHaveValue("1080");
  await expect(w.factor).toHaveValue("1");
  await expect(w.scaled).toHaveText("1920 × 1080 px");
  await expect(page.getByRole("button", { name: /重置/ })).toHaveCount(1);
  await picker.click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("option", { name: "0.5×", exact: true }).click();
  await expect(w.scaled).toHaveText("960 × 540 px");
  await expect(w.width).toHaveValue("1920");
  await expect(w.factor).toBeFocused();
  await picker.click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await w.factor.fill("0.50");
  await expect(page.getByRole("option", { name: "0.5×", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("option", { name: "1×", exact: true })).toHaveAttribute("aria-selected", "false");
});

test("selected portrait ratio stays inside the preview despite pixel rounding and scaling", async ({ page }) => {
  const w = workspace(page);
  const deviation = w.result.locator("div").filter({ has: page.getByText("比例偏差", { exact: true }) }).locator("dd");
  await expect(deviation).toHaveText("无偏差");
  await page.getByRole("button", { name: "应用比例 9:16", exact: true }).click();
  await expect(w.preview).toHaveAccessibleDescription(/1920 × 3413.*实际比例 1920:3413.*目标比例 9:16/);
  await expect(deviation).toHaveText("0.0098%");
  const label = w.preview.getByText("9:16", { exact: true });
  const frame = w.preview.locator('[data-slot="preview-result"]');
  for (const scaled of [false, true]) {
    if (scaled) {
      await page.getByRole("button", { name: "选择缩放倍数", exact: true }).click();
      await expect(w.factor).toHaveAttribute("aria-expanded", "true");
      await page.getByRole("option", { name: "2×", exact: true }).click();
      await expect(w.preview).toHaveAccessibleDescription(/3840 × 6826.*目标比例 9:16/);
    }
    await expect(label).toBeVisible();
    const screen = (await frame.boundingBox())!;
    const text = (await label.boundingBox())!;
    expect(text.x).toBeGreaterThan(screen.x);
    expect(text.x + text.width).toBeLessThan(screen.x + screen.width);
    expect(text.y).toBeGreaterThan(screen.y);
    expect(text.y + text.height).toBeLessThan(screen.y + screen.height);
  }
});

for (const viewportWidth of [1280, 375]) {
  test(`preview summary keeps results in place when ratios and scaling change at ${viewportWidth}px`, async ({ page }) => {
    await page.setViewportSize({ width: viewportWidth, height: 1000 });
    await page.evaluate(() => document.fonts.ready);
    const w = workspace(page);
    const preview = page.getByRole("region", { name: "实时预览", exact: true });
    const initialHeight = (await preview.boundingBox())!.height;
    const resultTop = () => w.result.evaluate(element => element.getBoundingClientRect().top + window.scrollY);
    const initialTop = await resultTop();
    for (const factor of ["2", "1", "3"]) {
      await page.getByRole("button", { name: "选择缩放倍数", exact: true }).click();
      await expect(w.factor).toHaveAttribute("aria-expanded", "true");
      await page.getByRole("option", { name: `${factor}×`, exact: true }).click();
      await page.getByRole("button", { name: "应用比例 9:16", exact: true }).click();
      await expect(w.preview).toHaveAccessibleDescription(/目标比例 9:16/);
      await expect.poll(async () => (await preview.boundingBox())!.height).toBe(initialHeight);
      await expect.poll(resultTop).toBe(initialTop);
    }
  });
}

for (const viewportWidth of [1280, 375]) {
  test(`preview measurements remain separate and the ratio stays visible at ${viewportWidth}px`, async ({ page }) => {
    await page.setViewportSize({ width: viewportWidth, height: 1000 });
    const w = workspace(page);
    for (const ratio of ["16:9", "9:16", "1:1", "21:9", "1:10"]) {
      if (ratio === "1:10") {
        await w.ratioWidth.fill("1");
        await w.ratioHeight.fill("10");
      } else {
        await page.getByRole("button", { name: `应用比例 ${ratio}`, exact: true }).click();
      }
      for (const factor of ["0.1", "0.5", "0.75", "0.99", "1.01", "1.25", "2", "3", "10", "100"]) {
        await w.factor.fill(factor);
        await page.keyboard.press("Tab");
        const label = w.preview.getByText(ratio, { exact: true });
        await expect(label).toBeVisible();
        const boxes = await w.preview.locator("text").evaluateAll(nodes => nodes.map(node => {
          const { x, y, width, height } = node.getBoundingClientRect();
          return { x, y, width, height, text: node.textContent };
        }));
        for (let i = 0; i < boxes.length; i++) {
          for (const other of boxes.slice(i + 1)) {
            const box = boxes[i];
            const overlapWidth = Math.min(box.x + box.width, other.x + other.width) - Math.max(box.x, other.x);
            const overlapHeight = Math.min(box.y + box.height, other.y + other.height) - Math.max(box.y, other.y);
            expect(overlapWidth <= 1 || overlapHeight <= 1, `${ratio} at ${factor}×: ${box.text} overlaps ${other.text}`).toBe(true);
          }
        }
        const canvas = (await w.preview.boundingBox())!;
        const text = (await label.boundingBox())!;
        expect(text.y).toBeGreaterThanOrEqual(canvas.y);
        expect(text.y + text.height).toBeLessThanOrEqual(canvas.y + canvas.height);
      }
    }
  });
}

test("preview geometry and labels follow scaling while retaining a source reference", async ({ page }) => {
  const w = workspace(page);
  const picker = page.getByRole("button", { name: "选择缩放倍数", exact: true });
  await picker.click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("option", { name: "2×", exact: true }).click();
  await expect(w.preview).toHaveAccessibleDescription(/3840 × 2160/);
  await expect(w.preview.getByText("3840 px", { exact: true })).toBeVisible();
  await expect(w.preview.getByText("2160 px", { exact: true })).toBeVisible();
  const frame = w.preview.locator('[data-slot="preview-result"]');
  const reference = w.preview.locator('[data-slot="preview-source"]');
  const sourceMeasurements = w.preview.locator('[data-slot="preview-source-measurements"]');
  await expect(sourceMeasurements.getByText("1920 px", { exact: true })).toBeVisible();
  await expect(sourceMeasurements.getByText("1080 px", { exact: true })).toBeVisible();
  await expect(w.preview.locator("text").filter({ hasText: /原始/ })).toHaveCount(0);
  expect((await frame.boundingBox())!.width / (await reference.boundingBox())!.width).toBeCloseTo(2, 1);
  await picker.click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await w.factor.fill(".5");
  await page.keyboard.press("Escape");
  await expect(w.preview).toHaveAccessibleDescription(/960 × 540/);
  await expect(sourceMeasurements.getByText("1920 px", { exact: true })).toBeVisible();
  await expect(sourceMeasurements.getByText("1080 px", { exact: true })).toBeVisible();
  expect((await frame.boundingBox())!.width / (await reference.boundingBox())!.width).toBeCloseTo(.5, 1);
  await picker.click();
  await expect(w.factor).toHaveAttribute("aria-expanded", "true");
  await w.factor.fill("-1");
  await page.keyboard.press("Escape");
  await expect(w.preview).toHaveAccessibleDescription(/上次有效结果.*960 × 540/);
  await expect(w.scaled).toHaveText("—");
  await page.getByRole("button", { name: "重置尺寸与比例", exact: true }).click();
  await expect(w.preview).toHaveAccessibleDescription(/1920 × 1080/);
  await expect(reference).toHaveCount(0);
});


test("source dimension rulers stay attached to their reference frame across scales", async ({ page }) => {
  const w = workspace(page);
  for (const factor of ["0.75", "1.25", "2", "3"]) {
    await w.factor.fill(factor);
    await page.keyboard.press("Tab");
    const geometry = await w.preview.evaluate(svg => {
      const source = svg.querySelector('[data-slot="preview-source"]') as SVGRectElement;
      const measurements = svg.querySelector('[data-slot="preview-source-measurements"]')!;
      const heightLabel = measurements.querySelectorAll("text")[1] as SVGTextElement;
      const transform = heightLabel.transform.baseVal.consolidate()!.matrix;
      const widthLabel = measurements.querySelector("text") as SVGTextElement;
      return {
        sourceLeft: source.x.baseVal.value, labelX: transform.e,
        sourceBottom: source.y.baseVal.value + source.height.baseVal.value,
        widthLabelY: widthLabel.y.baseVal.getItem(0).value,
      };
    });
    // A short label offset keeps the original height associated with the dashed frame.
    expect(geometry.sourceLeft - geometry.labelX).toBeGreaterThan(0);
    expect(geometry.sourceLeft - geometry.labelX).toBeLessThanOrEqual(32);
    expect(geometry.widthLabelY - geometry.sourceBottom).toBeGreaterThan(0);
    expect(geometry.widthLabelY - geometry.sourceBottom).toBeLessThanOrEqual(32);
  }
});
