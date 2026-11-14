import { expect, test, type Page } from "@playwright/test";

function workspace(page: Page) {
  const encoder = page.getByRole("region", { name: "字符串转 Base64", exact: true });
  const decoder = page.getByRole("region", { name: "Base64 转字符串", exact: true });
  return {
    encoder,
    decoder,
    encodeInput: encoder.getByRole("textbox", { name: "字符串", exact: true }),
    encodeOutput: encoder.getByRole("textbox", { name: "Base64 编码结果", exact: true }),
    decodeInput: decoder.getByRole("textbox", { name: "Base64", exact: true }),
    decodeOutput: decoder.getByRole("textbox", { name: "字符串解码结果", exact: true }),
  };
}

test.beforeEach(async ({ page }) => {
  await page.goto("/tools/base64");
});

test("independent encoder and decoder each have an editable input and read-only result", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.fill("你好😀");
  await fields.decodeInput.fill(" \tSGVsbG8\n");
  await expect(fields.encodeOutput).toHaveValue("5L2g5aW98J+YgA==");
  await expect(fields.decodeOutput).toHaveValue("Hello");
  await expect(fields.encodeInput).toHaveValue("你好😀");
  await expect(fields.decodeInput).toHaveValue(" \tSGVsbG8\n");
  await expect(fields.encodeInput).toBeEditable();
  await expect(fields.decodeInput).toBeEditable();
  await expect(fields.encodeOutput).not.toBeEditable();
  await expect(fields.decodeOutput).not.toBeEditable();
});

test("invalid input clears only its own stale result and recovers locally", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.fill("你好");
  await fields.decodeInput.fill("SGVsbG8=");
  await expect(fields.encodeOutput).toHaveValue("5L2g5aW9");
  await expect(fields.decodeOutput).toHaveValue("Hello");
  await fields.decodeInput.fill("!!!!");
  await expect(fields.decodeOutput).toHaveValue("");
  await expect(fields.decodeInput).toHaveValue("!!!!");
  await expect(fields.decodeInput).toHaveAttribute("aria-invalid", "true");
  await expect(fields.decoder.getByRole("alert")).toContainText("Base64");
  await expect(fields.encodeOutput).toHaveValue("5L2g5aW9");
  await expect(fields.encoder.getByRole("button", { name: "复制编码结果", exact: true })).toBeEnabled();
  await fields.decodeInput.fill("Zg==");
  await expect(fields.decodeOutput).toHaveValue("f");
  await expect(fields.decoder.getByRole("alert")).toHaveCount(0);
  await fields.encodeInput.fill("fo");
  await expect(fields.encodeOutput).toHaveValue("Zm8=");
  await expect(fields.decodeOutput).toHaveValue("f");
});

test("non-UTF-8 bytes report a decoding error without replacement text", async ({ page }) => {
  const fields = workspace(page);
  await fields.decodeInput.fill("SGVsbG8=");
  await expect(fields.decodeOutput).toHaveValue("Hello");
  await fields.decodeInput.fill("/w==");
  await expect(fields.decodeOutput).toHaveValue("");
  await expect(fields.decoder.getByRole("alert")).toContainText("UTF-8");
  await expect(fields.decoder.getByRole("button", { name: "复制解码结果", exact: true })).toBeDisabled();
});

test("encoder and decoder alphabet selections are independent and reprocess locally", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.fill("😀");
  await expect(fields.encodeOutput).toHaveValue("8J+YgA==");
  await fields.encoder.getByRole("radio", { name: "Base64URL", exact: true }).check();
  await expect(fields.encodeOutput).toHaveValue("8J-YgA==");
  await fields.decodeInput.fill("8J-YgA==");
  await expect(fields.decoder.getByRole("alert")).toBeVisible();
  await expect(fields.decoder.getByRole("radio", { name: "标准 Base64", exact: true })).toBeChecked();
  await fields.decoder.getByRole("radio", { name: "Base64URL", exact: true }).check();
  await expect(fields.decodeOutput).toHaveValue("😀");
  await fields.encoder.getByRole("radio", { name: "标准 Base64", exact: true }).check();
  await expect(fields.encodeOutput).toHaveValue("8J+YgA==");
  await expect(fields.decodeOutput).toHaveValue("😀");
  await expect(fields.decoder.getByRole("radio", { name: "Base64URL", exact: true })).toBeChecked();
});

test("encoding output options never modify the decoder", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.fill("f");
  await fields.decodeInput.fill("Zm8=");
  await expect(fields.decodeOutput).toHaveValue("fo");
  const padding = fields.encoder.getByRole("checkbox", { name: "省略补位 =" });
  const dataUrl = fields.encoder.getByRole("checkbox", { name: "输出 Data URL" });
  await padding.check();
  await expect(fields.encodeOutput).toHaveValue("Zg");
  await dataUrl.check();
  await expect(fields.encodeOutput).toHaveValue("data:text/plain;charset=utf-8;base64,Zg==");
  await expect(padding).not.toBeChecked();
  await expect(padding).toBeDisabled();
  await dataUrl.uncheck();
  await expect(fields.encodeOutput).toHaveValue("Zg");
  await expect(padding).toBeChecked();
  await expect(fields.decodeInput).toHaveValue("Zm8=");
  await expect(fields.decodeOutput).toHaveValue("fo");
});

test("Data URL decoding validates charset and recognizes standard payloads under URL-safe selection", async ({ page }) => {
  const fields = workspace(page);
  await fields.decoder.getByRole("radio", { name: "Base64URL", exact: true }).check();
  await fields.decodeInput.fill("data:text/plain;charset=iso-8859-1;base64,wqM=");
  await expect(fields.decoder.getByRole("alert")).toContainText("字符集");
  await fields.decodeInput.fill("data:text/plain;charset=us-ascii;base64,wqM=");
  await expect(fields.decoder.getByRole("alert")).toContainText("ASCII");
  await fields.decodeInput.fill("data:text/plain;charset=%zz;base64,wqM=");
  await expect(fields.decoder.getByRole("alert")).toContainText("字符集");
  await fields.decodeInput.fill("data:text/plain;charset=utf%2D8;base64,wqM=");
  await expect(fields.decodeOutput).toHaveValue("£");
});

test("each column copies its own actual result", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const fields = workspace(page);
  await fields.encodeInput.fill("Hello");
  await fields.decodeInput.fill("Zg==");
  await expect(fields.encodeOutput).toHaveValue("SGVsbG8=");
  await expect(fields.decodeOutput).toHaveValue("f");
  await fields.encoder.getByRole("button", { name: "复制编码结果", exact: true }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("SGVsbG8=");
  await fields.decoder.getByRole("button", { name: "复制解码结果", exact: true }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("f");
});

test("clipboard rejection preserves the result and allows retry", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.fill("Hello");
  await expect(fields.encodeOutput).toHaveValue("SGVsbG8=");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => { throw new DOMException("Denied", "NotAllowedError"); } },
    });
  });
  await fields.encoder.getByRole("button", { name: "复制编码结果", exact: true }).click();
  await expect(fields.encoder.getByRole("status").filter({ hasText: "复制失败" })).toBeVisible();
  await expect(fields.encodeOutput).toHaveValue("SGVsbG8=");
  await expect(fields.encoder.getByRole("button", { name: "复制编码结果", exact: true })).toBeEnabled();
});

test("clearing a column clears and focuses only its own input", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.fill("Hello");
  await fields.decodeInput.fill("Zg==");
  await expect(fields.encodeOutput).toHaveValue("SGVsbG8=");
  await expect(fields.decodeOutput).toHaveValue("f");
  await fields.encoder.getByRole("button", { name: "清空编码", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(fields.encodeInput).toHaveValue("");
  await expect(fields.encodeOutput).toHaveValue("");
  await expect(fields.encodeInput).toBeFocused();
  await expect(fields.decodeInput).toHaveValue("Zg==");
  await expect(fields.decodeOutput).toHaveValue("f");
  await fields.decoder.getByRole("button", { name: "清空解码", exact: true }).click();
  await expect(fields.decodeInput).toHaveValue("");
  await expect(fields.decodeOutput).toHaveValue("");
  await expect(fields.decodeInput).toBeFocused();
});

test("late clipboard completion cannot restore feedback after clearing its column", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.fill("Hello");
  await expect(fields.encodeOutput).toHaveValue("SGVsbG8=");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: () => new Promise<void>((resolve) => {
          window.addEventListener("finish-copy", () => resolve(), { once: true });
        }),
      },
    });
  });
  await fields.encoder.getByRole("button", { name: "复制编码结果", exact: true }).click();
  await fields.encoder.getByRole("button", { name: "清空编码", exact: true }).click();
  await page.evaluate(async () => {
    window.dispatchEvent(new Event("finish-copy"));
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
  await expect(fields.encoder.getByRole("status").filter({ hasText: "已复制" })).toHaveCount(0);
  await expect(fields.encoder.getByRole("button", { name: "复制编码结果", exact: true })).toBeDisabled();
});

test("pending conversions are independent and clearing one cannot cancel the other", async ({ page }) => {
  const fields = workspace(page);
  await expect(fields.encodeInput).toBeVisible();
  await page.clock.install();
  await fields.encodeInput.fill("Hello");
  await fields.decodeInput.fill("Zg==");
  await fields.encoder.getByRole("button", { name: "清空编码", exact: true }).click();
  await page.clock.runFor(500);
  await expect(fields.encodeOutput).toHaveValue("");
  await expect(fields.decodeOutput).toHaveValue("f");
});

test("composition pauses only its own column until composition ends", async ({ page }) => {
  const fields = workspace(page);
  await expect(fields.encodeInput).toBeVisible();
  await page.clock.install();
  await fields.encodeInput.dispatchEvent("compositionstart");
  await fields.encodeInput.fill("你好");
  await fields.decodeInput.fill("Zg==");
  await page.clock.runFor(500);
  await expect(fields.encodeOutput).toHaveValue("");
  await expect(fields.decodeOutput).toHaveValue("f");
  await fields.encodeInput.dispatchEvent("compositionend", { data: "你好" });
  await page.clock.runFor(300);
  await expect(fields.encodeOutput).toHaveValue("5L2g5aW9");
  await fields.decodeInput.dispatchEvent("compositionstart");
  await fields.decodeInput.fill("SGVsbG8=");
  await page.clock.runFor(500);
  await expect(fields.decodeOutput).toHaveValue("");
  await fields.decodeInput.dispatchEvent("compositionend", { data: "SGVsbG8=" });
  await page.clock.runFor(300);
  await expect(fields.decodeOutput).toHaveValue("Hello");
});

test("clearing a cancelled composition allows subsequent input", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.dispatchEvent("compositionstart");
  await fields.encodeInput.fill("未完成");
  await fields.encoder.getByRole("button", { name: "清空编码", exact: true }).click();
  await fields.encodeInput.fill("Hello");
  await expect(fields.encodeOutput).toHaveValue("SGVsbG8=");
});

test("rapid edits and an option change produce only the latest local result", async ({ page }) => {
  const fields = workspace(page);
  await expect(fields.encodeInput).toBeVisible();
  await page.clock.install();
  await fields.encodeInput.fill("Hello");
  await fields.encodeInput.fill("😀");
  await fields.encoder.getByRole("radio", { name: "Base64URL", exact: true }).check();
  await fields.decodeInput.fill("Zg==");
  await page.clock.runFor(500);
  await expect(fields.encodeOutput).toHaveValue("8J-YgA==");
  await expect(fields.decodeOutput).toHaveValue("f");
});

test("refresh resets both independent workspaces", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.fill("Hello");
  await fields.decodeInput.fill("Zg==");
  await expect(fields.encodeOutput).toHaveValue("SGVsbG8=");
  await expect(fields.decodeOutput).toHaveValue("f");
  await page.reload();
  await expect(fields.encodeInput).toHaveValue("");
  await expect(fields.encodeOutput).toHaveValue("");
  await expect(fields.decodeInput).toHaveValue("");
  await expect(fields.decodeOutput).toHaveValue("");
  await fields.decodeInput.fill("Zg==");
  await expect(fields.decodeOutput).toHaveValue("f");
});

test("large conversions run in actual workers and preserve independent results", async ({ page }) => {
  const fields = workspace(page);
  const encodingWorker = page.waitForEvent("worker");
  await fields.encodeInput.fill("foo".repeat(100_000));
  await encodingWorker;
  await expect(fields.encodeOutput).toHaveValue("Zm9v".repeat(100_000));
  const decodingWorker = page.waitForEvent("worker");
  await fields.decodeInput.fill("Zm9v".repeat(100_000));
  await decodingWorker;
  await expect(fields.decodeOutput).toHaveValue("foo".repeat(100_000));
});

test("clearing a running worker prevents a late result from replacing new input", async ({ page }) => {
  const fields = workspace(page);
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      postMessage(message: unknown) {
        setTimeout(() => super.postMessage(message), 300);
      }
    };
  });
  await page.reload();
  const workerStarted = page.waitForEvent("worker");
  await fields.encodeInput.fill("foo".repeat(100_000));
  const worker = await workerStarted;
  const workerStopped = worker.waitForEvent("close");
  await fields.encoder.getByRole("button", { name: "清空编码", exact: true }).click();
  await workerStopped;
  await fields.encodeInput.fill("f");
  await expect(fields.encodeOutput).toHaveValue("Zg==");
  await fields.decodeInput.fill("Zm8=");
  await expect(fields.decodeOutput).toHaveValue("fo");
  await expect(fields.encodeOutput).toHaveValue("Zg==");
});

test("worker construction failure shows a recoverable error without breaking small inputs", async ({ page }) => {
  const fields = workspace(page);
  await page.addInitScript(() => {
    window.Worker = new Proxy(window.Worker, {
      construct() { throw new DOMException("Blocked", "SecurityError"); },
    });
  });
  await page.reload();
  await fields.encodeInput.fill("foo".repeat(100_000));
  await expect(fields.encoder.getByRole("alert")).toContainText("后台计算");
  await expect(fields.encodeOutput).toHaveValue("");
  await fields.encodeInput.fill("f");
  await expect(fields.encodeOutput).toHaveValue("Zg==");
  await expect(fields.encoder.getByRole("alert")).toHaveCount(0);
});

test("changing encoding options reruns the large input with its new format", async ({ page }) => {
  const fields = workspace(page);
  const prefix = "YWFh".repeat(100_000);
  await fields.encodeInput.fill("a".repeat(300_000) + "😀");
  await expect(fields.encodeOutput).toHaveValue(prefix + "8J+YgA==");
  await fields.encoder.getByRole("radio", { name: "Base64URL", exact: true }).check();
  await fields.encoder.getByRole("checkbox", { name: "省略补位 =" }).check();
  await expect(fields.encodeOutput).toHaveValue(prefix + "8J-YgA");
  await fields.encoder.getByRole("radio", { name: "标准 Base64", exact: true }).check();
  await fields.encoder.getByRole("checkbox", { name: "输出 Data URL" }).check();
  await expect(fields.encodeOutput).toHaveValue("data:text/plain;charset=utf-8;base64," + prefix + "8J+YgA==");
});

test("worker codec errors preserve input and clear the old result", async ({ page }) => {
  const fields = workspace(page);
  await fields.decodeInput.fill("Zm9v".repeat(100_000));
  await expect(fields.decodeOutput).toHaveValue("foo".repeat(100_000));
  const invalid = "Zm9v".repeat(100_000) + "!";
  await fields.decodeInput.fill(invalid);
  await expect(fields.decoder.getByRole("alert")).toContainText("Base64");
  await expect(fields.decodeInput).toHaveValue(invalid);
  await expect(fields.decodeOutput).toHaveValue("");
  await fields.decodeInput.fill("Zg==");
  await expect(fields.decodeOutput).toHaveValue("f");
});

test("worker runtime failure is reported without leaving a pending conversion", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.Worker = new Proxy(NativeWorker, {
      construct() {
        const url = URL.createObjectURL(new Blob(["throw new Error('Worker failed')"], { type: "text/javascript" }));
        const worker = new NativeWorker(url);
        worker.addEventListener("error", () => URL.revokeObjectURL(url), { once: true });
        return worker;
      },
    });
  });
  await page.reload();
  const fields = workspace(page);
  await fields.encodeInput.fill("foo".repeat(100_000));
  await expect(fields.encoder.getByRole("alert")).toContainText("后台计算");
  await expect(fields.encodeOutput).toHaveValue("");
  await fields.encodeInput.fill("f");
  await expect(fields.encodeOutput).toHaveValue("Zg==");
});

test("keyboard format selection retains exactly one choice and reprocesses only that column", async ({ page }) => {
  const fields = workspace(page);
  await fields.encodeInput.fill("😀");
  await fields.decodeInput.fill("Zg==");
  const formats = fields.encoder.getByRole("radiogroup", { name: "Base64 格式" });
  const standard = formats.getByRole("radio", { name: "标准 Base64", exact: true });
  const urlSafe = formats.getByRole("radio", { name: "Base64URL", exact: true });
  await standard.focus();
  await page.keyboard.press("ArrowRight");
  await expect(urlSafe).toBeChecked();
  await expect(standard).not.toBeChecked();
  await expect(fields.encodeOutput).toHaveValue("8J-YgA==");
  await expect(fields.decodeOutput).toHaveValue("f");
  await page.keyboard.press("Space");
  await expect(urlSafe).toBeChecked();
});

test("restricted output options explain their requirements only while restricted", async ({ page }) => {
  const { encoder } = workspace(page);
  const padding = encoder.getByRole("checkbox", { name: "省略补位 =", exact: true });
  const dataUrl = encoder.getByRole("checkbox", { name: "输出 Data URL", exact: true });
  await dataUrl.check();
  await expect(padding).toBeDisabled();
  await expect(padding).toHaveAccessibleDescription(/Data URL.*保留补位/);
  await dataUrl.uncheck();
  await encoder.getByRole("radio", { name: "Base64URL", exact: true }).check();
  await expect(dataUrl).toBeDisabled();
  await expect(dataUrl).toHaveAccessibleDescription(/Data URL.*标准 Base64/);
  await encoder.getByRole("radio", { name: "标准 Base64", exact: true }).check();
  await expect(padding).toBeEnabled();
  await expect(dataUrl).toBeEnabled();
  await expect(padding).toHaveAccessibleDescription("");
  await expect(dataUrl).toHaveAccessibleDescription("");
});

test("enlarged text keeps both format choices reachable without horizontal page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const { encoder, encodeInput, encodeOutput } = workspace(page);
  await encodeInput.fill("😀");
  for (const fontSize of [24, 32]) {
    await page.evaluate((size) => { document.documentElement.style.fontSize = `${size}px`; }, fontSize);
    const formats = encoder.getByRole("radiogroup", { name: "Base64 格式" });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const bounds = await formats.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(375);
    await formats.getByRole("radio", { name: "Base64URL", exact: true }).check();
    await expect(encodeOutput).toHaveValue("8J-YgA==");
    await formats.getByRole("radio", { name: "标准 Base64", exact: true }).check();
    await expect(encodeOutput).toHaveValue("8J+YgA==");
  }
});
