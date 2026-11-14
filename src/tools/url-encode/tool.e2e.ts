import { expect, test, type Page } from "@playwright/test";

function workspace(page: Page) {
  const encoder = page.getByRole("region", { name: "URL 编码", exact: true });
  const decoder = page.getByRole("region", { name: "URL 解码", exact: true });
  return {
    encoder, decoder,
    encodeInput: encoder.getByRole("textbox", { name: "原始字符串", exact: true }),
    encodeOutput: encoder.getByRole("textbox", { name: "URL 编码结果", exact: true }),
    decodeInput: decoder.getByRole("textbox", { name: "待解码内容", exact: true }),
    decodeOutput: decoder.getByRole("textbox", { name: "字符串解码结果", exact: true }),
  };
}

test.beforeEach(async ({ page }) => { await page.goto("/tools/url-encode"); });

test("independent columns encode and decode Unicode with literal plus preserved", async ({ page }) => {
  const w = workspace(page);
  await w.encodeInput.fill("你好😀 +&/");
  await w.decodeInput.fill("a+b%20c%2520");
  await expect(w.encodeOutput).toHaveValue("%E4%BD%A0%E5%A5%BD%F0%9F%98%80%20%2B%26%2F");
  await expect(w.decodeOutput).toHaveValue("a+b c%20");
  await expect(w.encodeOutput).not.toBeEditable();
  await expect(w.decodeOutput).not.toBeEditable();
});

test("each mode reprocesses only its own input", async ({ page }) => {
  const w = workspace(page);
  await w.encodeInput.fill("https://example.com/你好?q=a b&n=1");
  await w.decodeInput.fill("%2F%E4%BD%A0%3Fq%3D1");
  await expect(w.decodeOutput).toHaveValue("/你?q=1");
  await w.encoder.getByRole("radio", { name: "完整 URL", exact: true }).check();
  await expect(w.encodeOutput).toHaveValue("https://example.com/%E4%BD%A0%E5%A5%BD?q=a%20b&n=1");
  await expect(w.decoder.getByRole("radio", { name: "URL 组件", exact: true })).toBeChecked();
  await expect(w.decodeOutput).toHaveValue("/你?q=1");
  await w.decoder.getByRole("radio", { name: "完整 URL", exact: true }).check();
  await expect(w.decodeOutput).toHaveValue("%2F你%3Fq%3D1");
  await expect(w.encodeInput).toHaveValue("https://example.com/你好?q=a b&n=1");
});

test("malformed input clears its own result and recovers without changing the other column", async ({ page }) => {
  const w = workspace(page);
  await w.encodeInput.fill("a b");
  await w.decodeInput.fill("%41");
  await expect(w.decodeOutput).toHaveValue("A");
  await w.decodeInput.fill("%FF");
  await expect(w.decoder.getByRole("alert")).toContainText("UTF-8");
  await expect(w.decodeInput).toHaveAttribute("aria-invalid", "true");
  await expect(w.decodeOutput).toHaveValue("");
  await expect(w.decoder.getByRole("button", { name: "复制解码结果" })).toBeDisabled();
  await expect(w.encodeOutput).toHaveValue("a%20b");
  await w.decodeInput.fill("%E4%BD%A0");
  await expect(w.decodeOutput).toHaveValue("你");
  await expect(w.decoder.getByRole("alert")).toHaveCount(0);
});

test("copy and clear act on their own column", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const w = workspace(page);
  await w.encodeInput.fill("a b");
  await w.decodeInput.fill("%2B");
  await expect(w.encodeOutput).toHaveValue("a%20b");
  await expect(w.decodeOutput).toHaveValue("+");
  await w.encoder.getByRole("button", { name: "复制编码结果" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("a%20b");
  await w.decoder.getByRole("button", { name: "复制解码结果" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("+");
  await w.encoder.getByRole("button", { name: "清空编码" }).click();
  await expect(w.encodeInput).toBeFocused();
  await expect(w.encodeInput).toHaveValue("");
  await expect(w.encodeOutput).toHaveValue("");
  await expect(w.decodeOutput).toHaveValue("+");
});

test("latest input and mode win while composition pauses only its own column", async ({ page }) => {
  const w = workspace(page);
  await expect(w.encodeInput).toBeVisible();
  await page.clock.install();
  await w.encodeInput.dispatchEvent("compositionstart");
  await w.encodeInput.fill("旧值");
  await w.encodeInput.fill("你好 /");
  await w.encoder.getByRole("radio", { name: "完整 URL", exact: true }).check();
  await w.decodeInput.fill("%2B");
  await page.clock.runFor(500);
  await expect(w.encodeOutput).toHaveValue("");
  await expect(w.decodeOutput).toHaveValue("+");
  await w.encodeInput.dispatchEvent("compositionend", { data: "你好 /" });
  await page.clock.runFor(300);
  await expect(w.encodeOutput).toHaveValue("%E4%BD%A0%E5%A5%BD%20/");
});

test("clipboard rejection preserves the result and clearing resets the error", async ({ page }) => {
  const w = workspace(page);
  await w.encodeInput.fill("a b");
  await expect(w.encodeOutput).toHaveValue("a%20b");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => { throw new DOMException("Denied", "NotAllowedError"); } },
    });
  });
  await w.encoder.getByRole("button", { name: "复制编码结果" }).click();
  await expect(w.encoder.getByRole("status")).toContainText("复制失败");
  await expect(w.encodeOutput).toHaveValue("a%20b");
  await w.encoder.getByRole("button", { name: "清空编码" }).click();
  await expect(w.encodeInput).toBeFocused();
  await expect(w.encoder.getByRole("status")).toBeEmpty();
});

test("oversized input reports an error and recovers after a smaller replacement", async ({ page }) => {
  const w = workspace(page);
  await w.encodeInput.fill("a".repeat(1024 * 1024 + 1));
  await expect(w.encoder.getByRole("alert")).toContainText("过长");
  await expect(w.encodeOutput).toHaveValue("");
  await w.encodeInput.fill("a b");
  await expect(w.encodeOutput).toHaveValue("a%20b");
  await expect(w.encoder.getByRole("alert")).toHaveCount(0);
  await w.decodeInput.fill("a".repeat(1024 * 1024 + 1));
  await expect(w.decoder.getByRole("alert")).toContainText("过长");
  await w.decodeInput.fill("%2B");
  await expect(w.decodeOutput).toHaveValue("+");
});

test("mode controls work by keyboard and remain reachable at enlarged text sizes", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const w = workspace(page);
  await w.encodeInput.fill("a/b");
  await w.decodeInput.fill("%2F");
  for (const size of [16, 24, 32]) {
    await page.evaluate((fontSize) => { document.documentElement.style.fontSize = `${fontSize}px`; }, size);
    const modes = w.encoder.getByRole("radiogroup", { name: "URL 转换模式" });
    const component = modes.getByRole("radio", { name: "URL 组件", exact: true });
    const url = modes.getByRole("radio", { name: "完整 URL", exact: true });
    await component.focus();
    await page.keyboard.press("ArrowRight");
    await expect(url).toBeChecked();
    await expect(component).not.toBeChecked();
    await expect(w.encodeOutput).toHaveValue("a/b");
    await expect(w.decodeOutput).toHaveValue("/");
    await expect(w.decoder.getByRole("radio", { name: "URL 组件", exact: true })).toBeChecked();
    await page.keyboard.press("ArrowLeft");
    await expect(component).toBeChecked();
    await expect(w.encodeOutput).toHaveValue("a%2Fb");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test("refresh resets both panels and their modes", async ({ page }) => {
  const w = workspace(page);
  await w.encodeInput.fill("a/b");
  await w.encoder.getByRole("radio", { name: "完整 URL", exact: true }).check();
  await w.decodeInput.fill("%20");
  await expect(w.encodeOutput).toHaveValue("a/b");
  await expect(w.decodeOutput).toHaveValue(" ");
  await page.reload();
  await expect(w.encodeInput).toHaveValue("");
  await expect(w.decodeInput).toHaveValue("");
  await expect(w.encodeOutput).toHaveValue("");
  await expect(w.decodeOutput).toHaveValue("");
  await expect(w.encoder.getByRole("radio", { name: "URL 组件", exact: true })).toBeChecked();
  await w.decodeInput.fill("%252F");
  await expect(w.decodeOutput).toHaveValue("%2F");
});

test("expanded encoder output can be decoded in either mode", async ({ page }) => {
  const w = workspace(page);
  const input = "中😀".repeat(60_000);
  for (const mode of ["URL 组件", "完整 URL"]) {
    await w.encoder.getByRole("radio", { name: mode, exact: true }).check();
    await w.decoder.getByRole("radio", { name: mode, exact: true }).check();
    await w.encodeInput.fill(input);
    await expect.poll(async () => await w.encodeOutput.inputValue() === "%E4%B8%AD%F0%9F%98%80".repeat(60_000)).toBe(true);
    await w.decodeInput.fill(await w.encodeOutput.inputValue());
    await expect.poll(async () => await w.decodeOutput.inputValue() === input).toBe(true);
    await expect(w.decoder.getByRole("alert")).toHaveCount(0);
  }
});
