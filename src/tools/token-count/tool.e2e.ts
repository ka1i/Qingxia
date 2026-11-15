import { expect, test, type Page } from "@playwright/test";

function workspace(page: Page) {
  const region = page.getByRole("region", { name: "Token 计数工作区", exact: true });
  return {
    region,
    input: region.getByRole("textbox", { name: "待统计文本", exact: true }),
    result: region.getByRole("status", { name: "Token 数", exact: true }),
    clear: region.getByRole("button", { name: "清空文本", exact: true }),
  };
}

test.beforeEach(async ({ page }) => { await page.goto("/tools/token-count"); });

test("counts multilingual literal text with one fixed tokenizer and treats empty text as zero", async ({ page }) => {
  const w = workspace(page);
  await expect(w.result).toHaveText("0");
  await expect(w.region.getByRole("radiogroup")).toHaveCount(0);
  await w.input.fill("你好，世界！");
  await expect(w.result).toHaveText("4");
  await w.input.fill("<|endoftext|> <|im_start|>");
  await expect(w.result).toHaveText("13");
  await w.input.fill("\n\t  \n");
  await expect(w.result).toHaveText("2");
});

test("clear resets the count and returns focus to the input", async ({ page }) => {
  const w = workspace(page);
  await w.input.fill("你好，世界！");
  await expect(w.result).toHaveText("4");
  await w.clear.click();
  await expect(w.input).toBeFocused();
  await expect(w.input).toHaveValue("");
  await expect(w.result).toHaveText("0");
});

test("composition pauses counting and only the latest completed input is counted", async ({ page }) => {
  const w = workspace(page);
  await w.input.dispatchEvent("compositionstart");
  await w.input.fill("旧文本");
  await w.input.fill("你好，世界！");
  await expect(w.result).toHaveText("—");
  await w.input.dispatchEvent("compositionend", { data: "你好，世界！" });
  await expect(w.result).toHaveText("4");
  await w.input.fill("hello world");
  await w.input.fill("你好，世界！");
  await expect(w.result).toHaveText("4");
});

test("oversized input is rejected and replacement text recovers", async ({ page }) => {
  const w = workspace(page);
  await w.input.fill("a".repeat(1024 * 1024 + 1));
  await expect(w.region.getByRole("alert")).toContainText("过长");
  await expect(w.input).toHaveAttribute("aria-invalid", "true");
  await w.input.fill("hello world");
  await expect(w.result).toHaveText("2");
  await expect(w.region.getByRole("alert")).toHaveCount(0);
});

test("a Worker creation failure offers retry and the same text can recover", async ({ page }) => {
  await page.evaluate(() => {
    const NativeWorker = window.Worker;
    let failOnce = true;
    window.Worker = new Proxy(NativeWorker, { construct(target, args) {
      if (failOnce) { failOnce = false; throw new Error("Worker unavailable"); }
      return Reflect.construct(target, args);
    } });
  });
  const w = workspace(page);
  await w.input.fill("hello world");
  await expect(w.region.getByRole("alert")).toContainText("计数失败");
  await w.region.getByRole("button", { name: "重试计数", exact: true }).click();
  await expect(w.result).toHaveText("2");
});

test("Worker is reused between counts and terminated on navigation", async ({ page }) => {
  await page.evaluate(() => {
    const NativeWorker = window.Worker;
    const stats = { created: 0, terminated: 0 };
    Object.assign(window, { tokenWorkerStats: stats });
    window.Worker = new Proxy(NativeWorker, { construct(target, args) {
      const worker = Reflect.construct(target, args) as Worker;
      stats.created++;
      const terminate = worker.terminate.bind(worker);
      worker.terminate = () => { stats.terminated++; terminate(); };
      return worker;
    } });
  });
  const w = workspace(page);
  await w.input.fill("hello world");
  await expect(w.result).toHaveText("2");
  await w.input.fill("你好，世界！");
  await expect(w.result).toHaveText("4");
  const stats = () => page.evaluate(() => (window as unknown as { tokenWorkerStats: { created: number; terminated: number } }).tokenWorkerStats);
  await expect.poll(stats).toEqual({ created: 1, terminated: 0 });
  await page.getByRole("link", { name: "全部工具", exact: true }).first().click();
  await expect(w.region).toHaveCount(0);
  await expect.poll(stats).toEqual({ created: 1, terminated: 1 });
});

test("large supported text stays interactive and clearing never restores an old count", async ({ page }) => {
  const w = workspace(page);
  await w.input.fill("你好，世界！".repeat(100_000));
  await expect(w.result).toHaveText("400,000");
  await w.input.fill("旧的长文本".repeat(120_000));
  await w.clear.click();
  await expect(w.input).toHaveValue("");
  await expect(w.result).toHaveText("0");
  await w.input.fill("hello world");
  await expect(w.result).toHaveText("2");
});

test("controls remain usable with narrow viewports and enlarged text", async ({ page }) => {
  const w = workspace(page);
  for (const width of [375, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const size of [16, 32]) {
      await page.evaluate(value => { document.documentElement.style.fontSize = `${value}px`; }, size);
      await w.input.fill("你好，世界！");
      await expect(w.result).toHaveText("4");
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  }
});

for (const failure of ["missing", "corrupt"] as const) {
  test(`a ${failure} vocabulary is rejected and retry loads verified data`, async ({ page }) => {
    let failOnce = true;
    await page.route("**/tokenizers/o200k_base.tiktoken", async route => {
      if (failOnce) {
        failOnce = false;
        await route.fulfill({ status: failure === "missing" ? 404 : 200, body: "corrupt vocabulary" });
      } else await route.continue();
    });
    const w = workspace(page);
    await w.input.fill("你好，世界！");
    await expect(w.region.getByRole("alert")).toContainText("分词器");
    await w.region.getByRole("button", { name: "重试计数", exact: true }).click();
    await expect(w.result).toHaveText("4");
  });
}

test("the vocabulary loads only when needed, stays cached, and stale input never replaces the latest text", async ({ page }) => {
  const requested: string[] = [];
  page.on("request", request => { if (request.url().includes("/tokenizers/")) requested.push(new URL(request.url()).pathname); });
  let release: (() => void) | undefined;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/tokenizers/o200k_base.tiktoken", async route => { await blocked; await route.continue(); });
  const w = workspace(page);
  await expect(w.result).toHaveText("0");
  expect(requested).toEqual([]);
  await w.input.fill("你好，世界！");
  await expect.poll(() => requested.length).toBe(1);
  await w.input.fill("hello world");
  release!();
  await expect(w.result).toHaveText("2");
  await w.input.fill("你好，世界！");
  await expect(w.result).toHaveText("4");
  await w.input.fill("hello world");
  await expect(w.result).toHaveText("2");
  expect(requested).toEqual(["/tokenizers/o200k_base.tiktoken"]);
});

test("an unresponsive Worker times out and can be replaced", async ({ page }) => {
  const w = workspace(page);
  await expect(w.input).toBeVisible();
  await page.evaluate(() => {
    const NativeWorker = window.Worker;
    let stallOnce = true;
    window.Worker = new Proxy(NativeWorker, { construct(target, args) {
      const worker = Reflect.construct(target, args) as Worker;
      if (stallOnce) { stallOnce = false; worker.postMessage = () => {}; }
      return worker;
    } });
  });
  await page.clock.install();
  await w.input.fill("hello world");
  await page.clock.runFor(15_200);
  await expect(w.region.getByRole("alert")).toContainText("超时");
  await w.region.getByRole("button", { name: "重试计数", exact: true }).click();
  await page.clock.runFor(200);
  await expect(w.result).toHaveText("2");
});

test("shows the supplied example in a live Token Map and Token IDs without switching views", async ({ page }) => {
  const w = workspace(page);
  await w.input.fill("120K你好呀");
  await expect(w.result).toHaveText("4");
  await expect(w.region.getByRole("status", { name: "字符数", exact: true })).toHaveText("7");
  const map = w.region.getByRole("region", { name: "Token Map", exact: true });
  const ids = w.region.getByRole("region", { name: "Token IDs", exact: true });
  await expect(map.getByRole("group", { name: "彩色分词文本", exact: true })).toHaveText("120K你好呀");
  await expect(ids).toContainText("[6106, 42, 177519, 167763]");
  await expect(w.region.getByRole("tablist")).toHaveCount(0);
  await w.clear.click();
  await expect(w.region.getByRole("status", { name: "字符数", exact: true })).toHaveText("0");
  await expect(map.getByRole("group", { name: "彩色分词文本", exact: true })).toHaveText("分词结果会显示在这里");
  await expect(ids).not.toContainText("6106");
});

test("Unicode graphemes and literal markup stay readable in the map", async ({ page }) => {
  const w = workspace(page);
  const map = w.region.getByRole("group", { name: "彩色分词文本", exact: true });
  for (const text of ["🫠", "👩🏽‍💻", "ياخشىمۇسىز دۇنيا", "e\u0301", "\uFEFFhello", "<script>alert(1)</script>"]) {
    await w.input.fill(text);
    await expect(map).toHaveText(text);
    await expect(w.region.getByRole("status", { name: "字符数", exact: true })).toHaveText(String(Array.from(text).length));
    expect(await map.locator("script").count()).toBe(0);
  }
});

test("large previews stay bounded while statistics include the whole input", async ({ page }) => {
  const w = workspace(page);
  await w.input.fill("a ".repeat(1000));
  await expect(w.result).toHaveText("1,001");
  await expect(w.region.getByRole("status", { name: "字符数", exact: true })).toHaveText("2,000");
  await expect(w.region.getByText("仅预览前 1,000 个 Token，统计涵盖完整文本。", { exact: true })).toBeVisible();
  await w.input.fill("120K你好呀");
  await expect(w.result).toHaveText("4");
  await expect(w.region.getByText("仅预览前 1,000 个 Token，统计涵盖完整文本。", { exact: true })).toHaveCount(0);
});

test("renders the official Show example with complete map and matching token IDs", async ({ page }) => {
  const w = workspace(page);
  const text = "Many words map to one token, but some don't: indivisible.\n\nUnicode characters like emojis may be split into many tokens containing the underlying bytes: 🤚🏾\n\nSequences of characters commonly found next to each other may be grouped together: 1234567890";
  await w.input.fill(text);
  await expect(w.result).toHaveText("53");
  await expect(w.region.getByRole("status", { name: "字符数", exact: true })).toHaveText("250");
  const map = w.region.getByRole("group", { name: "彩色分词文本", exact: true });
  await expect(map).toHaveText(text);
  await expect(map.locator("span").filter({ hasText: /^🤚🏾$/ })).toHaveCount(1);
  await expect(w.region.getByRole("group", { name: "Token ID 列表", exact: true })).toHaveText(JSON.stringify([12488, 6391, 4014, 316, 1001, 6602, 11, 889, 1236, 4128, 25, 3862, 181386, 364, 61064, 9862, 1299, 166700, 1340, 413, 12648, 1511, 1991, 20290, 15683, 290, 27899, 11643, 25, 93643, 248, 52622, 122, 279, 168191, 328, 9862, 22378, 2491, 2613, 316, 2454, 1273, 1340, 413, 73263, 4717, 25, 220, 7633, 19354, 29338, 15]).replaceAll(",", ", "));
});

test("editing keeps preview height stable until the next analysis and clear resets it", async ({ page }) => {
  const w = workspace(page);
  const map = w.region.getByRole("region", { name: "Token Map", exact: true });
  const preview = map.locator("..");
  await w.input.fill("hello world\n".repeat(40));
  await expect(w.result).toHaveText("120");
  const height = await preview.evaluate(node => node.getBoundingClientRect().height);
  await page.clock.install();
  await w.input.fill("hello world\n".repeat(40) + "!");
  await expect(w.result).toHaveText("—");
  expect(await preview.evaluate(node => node.getBoundingClientRect().height)).toBe(height);
  await page.clock.runFor(200);
  await expect(w.result).toHaveText("121");
  await w.input.dispatchEvent("compositionstart");
  expect(await preview.evaluate(node => node.getBoundingClientRect().height)).toBe(height);
  await w.clear.click();
  await expect(w.result).toHaveText("0");
  expect(await preview.evaluate(node => node.getBoundingClientRect().height)).toBeLessThan(height);
});

test("mixed Uyghur paragraphs follow their own text direction like the input", async ({ page }) => {
  const w = workspace(page);
  await w.input.fill("Hello\n\nياخشىمۇسىز دۇنيا\n\n你好");
  await expect(w.result).toHaveText("13");
  const text = w.region.getByRole("group", { name: "彩色分词文本", exact: true }).locator("div");
  await expect(text).toHaveCSS("unicode-bidi", "plaintext");
});

test("Unicode version boundaries retain the official token count and IDs", async ({ page }) => {
  const w = workspace(page);
  const text = "a\u088f's";
  await w.input.fill(text);
  await expect(w.result).toHaveText("6");
  await expect(w.region.getByRole("status", { name: "字符数", exact: true })).toHaveText("4");
  await expect(w.region.getByRole("group", { name: "彩色分词文本", exact: true })).toHaveText(text);
  await expect(w.region.getByRole("group", { name: "Token ID 列表", exact: true })).toHaveText("[64, 156, 95, 237, 6, 82]");
});
