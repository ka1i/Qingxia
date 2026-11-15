import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/tools/drama-prompts");
});

test("builds useful prompts without project setup and retains shared and per-task inputs", async ({ page, context }) => {
  await expect(page.getByRole("heading", { name: "短剧提示词", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "三视图", exact: true }).click();
  const output = page.getByRole("textbox", { name: "提示词", exact: true });
  await expect(output).toHaveValue("");
  await expect(page.getByRole("button", { name: "复制提示词", exact: true })).toBeDisabled();
  await page.getByRole("textbox", { name: "创作设定", exact: true }).fill("修表师在旧车站发现一枚能倒转时间的怀表。");
  const style = page.getByRole("combobox", { name: "视觉风格", exact: false });
  await page.getByRole("button", { name: "选择视觉风格预设", exact: true }).click();
  await page.getByRole("option", { name: "二维动画", exact: true }).click();
  await expect(style).toHaveValue("二维动画");
  await expect(output).toHaveValue(/视觉风格：二维动画/);
  await style.fill("二维动画，低饱和暖色调");
  await style.press("Escape");
  await page.getByRole("textbox", { name: "补充要求", exact: false }).fill("保留蓝色围巾");
  await page.getByRole("button", { name: "标签", exact: true }).click();
  await page.getByRole("menuitem", { name: "拟人化", exact: true }).click();
  await page.getByRole("button", { name: "标签", exact: true }).click();
  await page.getByRole("menuitem", { name: "机械仿生", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "补充要求", exact: false })).toHaveValue("保留蓝色围巾\n拟人化\n机械仿生");
  await expect(page.getByRole("textbox", { name: "标签", exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "常用要求", exact: true }).click();
  await page.getByRole("menuitem", { name: "主体一致性", exact: true }).click();
  await expect(output).toHaveValue(/保持人物的五官、体型、发型、服装和配饰一致/);
  await expect(output).toHaveValue(/正面、侧面、背面/);
  await expect(output).not.toHaveValue(/9:16/);
  await page.getByRole("button", { name: "表情", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "补充要求", exact: false })).toHaveValue("");
  await page.getByRole("button", { name: "标签", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "夸张表情", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "机械仿生", exact: true })).toHaveCount(0);
  await expect(page.getByRole("menu")).toHaveCSS("opacity", "1");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
  await expect(output).toHaveValue(/修表师/);
  await expect(style).toHaveValue("二维动画，低饱和暖色调");
  await expect(output).toHaveValue(/二维动画，低饱和暖色调/);
  await page.getByRole("button", { name: "三视图", exact: true }).click();
  await expect(output).toHaveValue(/保留蓝色围巾/);
  await expect(page.getByRole("textbox", { name: "补充要求", exact: false })).toHaveValue(/拟人化\n机械仿生/);
  await page.getByRole("button", { name: "标签", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "拟人化", exact: true })).toBeDisabled();
  await expect(page.getByRole("menu")).toHaveCSS("opacity", "1");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
  const detail = page.getByRole("textbox", { name: "补充要求", exact: false });
  await expect(detail).toHaveValue(/保持人物的五官、体型、发型、服装和配饰一致/);
  await page.getByRole("button", { name: "常用要求", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "主体一致性", exact: true })).toBeDisabled();
  await expect(page.getByRole("menu")).toHaveCSS("opacity", "1");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toBeHidden();
  await detail.fill("保留蓝色围巾，自定义修改后的要求");
  await expect(output).not.toHaveValue(/保持人物的五官、体型、发型、服装和配饰一致/);
  await expect(output).toHaveValue(/自定义修改后的要求/);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "复制提示词", exact: true }).click();
  await expect(page.getByRole("button", { name: "已复制", exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await output.inputValue());
  await page.getByRole("textbox", { name: "创作设定", exact: true }).fill(" ");
  await expect(output).toHaveValue("");
});

test("uses task-appropriate framing", async ({ page }) => {
  await page.getByRole("button", { name: "视频", exact: true }).click();
  await page.getByRole("textbox", { name: "创作设定", exact: true }).fill("修表师抬头看向站台时钟。");
  await page.getByRole("button", { name: "画幅 默认 9:16", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "16:9", exact: true }).click();
  await expect(page.getByRole("menuitemradio", { name: "16:9", exact: true })).toBeHidden();
  const output = page.getByRole("textbox", { name: "提示词", exact: true });
  await expect(output).toHaveValue(/画幅：16:9/);
  await expect(output).not.toHaveValue(/未指定画幅时/);
  await page.getByRole("button", { name: "画幅 16:9", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "默认 9:16", exact: true }).click();
  await expect(output).toHaveValue(/未指定画幅时，使用9:16/);
  await expect(output).not.toHaveValue(/\n\n画幅：/);
  await page.getByRole("button", { name: "画幅 默认 9:16", exact: true }).click();
  await page.getByRole("menuitemradio", { name: "9:16", exact: true }).click();
  await expect(output).toHaveValue(/画幅：9:16/);
  await expect(output).not.toHaveValue(/未指定画幅时/);
  await page.getByRole("button", { name: "剧本拆解", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "提示词", exact: true })).toHaveValue(/镜头表/);
  await expect(page.getByRole("button", { name: /^画幅 / })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "提示词", exact: true })).not.toHaveValue(/画幅：/);
});

test("stays usable at narrow widths and reports clipboard failures", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  for (const name of ["三视图", "多角度", "剧本拆解", "视频"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("textbox", { name: "创作设定", exact: true }).fill("旧车站的钟声响起。");
  await page.evaluate(() => Object.defineProperty(navigator.clipboard, "writeText", { value: () => Promise.reject(new Error("denied")), configurable: true }));
  await page.getByRole("button", { name: "复制提示词", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "复制失败" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("updates style suggestions while preserving selected and custom styles", async ({ page }) => {
  const style = page.getByRole("combobox", { name: "视觉风格", exact: false });
  const open = page.getByRole("button", { name: "选择视觉风格预设", exact: true });
  await page.getByRole("textbox", { name: "创作设定", exact: true }).fill("修表师在旧车站等待来客。");
  await open.click();
  await expect(page.getByRole("option", { name: "半写实", exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: "纪录片", exact: true })).toHaveCount(0);
  await page.getByRole("option", { name: "半写实", exact: true }).click();
  await page.getByRole("group", { name: "场景与道具任务", exact: true }).getByRole("button", { name: "设定", exact: true }).click();
  await expect(style).toHaveValue("半写实");
  await open.click();
  await expect(page.getByRole("option", { name: "三维渲染", exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: "半写实", exact: true })).toHaveCount(0);
  await expect(page.locator('[data-slot="combobox-content"]')).toHaveCSS("opacity", "1");
  await style.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(style).toHaveValue("半写实");
  await style.fill("自定义水墨，低饱和");
  await style.press("Tab");
  await page.getByRole("button", { name: "视频", exact: true }).click();
  await open.click();
  await expect(page.getByRole("option", { name: "纪录片", exact: true })).toBeVisible();
  await expect(page.locator('[data-slot="combobox-content"]')).toHaveCSS("opacity", "1");
  await style.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
  await expect(style).toHaveValue("自定义水墨，低饱和");
  await expect(page.getByRole("textbox", { name: "提示词", exact: true })).toHaveValue(/视觉风格：自定义水墨，低饱和/);
});


test("offers distinct pose, interaction, prop, keyframe and continuity tasks", async ({ page }) => {
  const context = page.getByRole("textbox", { name: "创作设定", exact: true });
  const output = page.getByRole("textbox", { name: "提示词", exact: true });
  const detail = page.getByRole("textbox", { name: "补充要求", exact: false });
  await expect(page.getByRole("heading", { name: "角色设定", exact: true })).toBeVisible();
  await context.fill("修表师将旧怀表递给旅人，随后旅人走出车站。");
  for (const [name, keyword, framed] of [
    ["动作姿态", "重心", false], ["多人互动", "道具归属", true],
    ["道具", "材质", false], ["首尾帧", "两张独立图像", true],
    ["接续", "接续建议", false],
  ] as const) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(output).toHaveValue(new RegExp(keyword));
    await expect(context).toHaveValue(/修表师将旧怀表/);
    await expect(detail).toHaveValue("");
    await detail.fill(`${name}专属要求`);
    await expect(page.getByRole("button", { name: /^画幅 / })).toHaveCount(framed ? 1 : 0);
    await page.getByRole("button", { name: "常用要求", exact: true }).click();
    await page.getByRole("menuitem").first().click();
    await expect(detail).toHaveValue(new RegExp(`${name}专属要求\\n`));
  }
  await expect(output).not.toHaveValue(/不额外添加字幕|画幅：/);
  await page.getByRole("button", { name: "首尾帧", exact: true }).click();
  await expect(output).toHaveValue(/不是视频/);
  await expect(detail).toHaveValue(/首尾帧专属要求/);
});
