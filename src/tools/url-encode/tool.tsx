"use client";

import { useState } from "react";
import { TextConversionPanel, useTextConversion } from "@/components/toolbox/text-converter";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { decodeUrl, encodeUrl, type UrlMode } from "./codec";

function UrlPanel({ operation }: { operation: "encode" | "decode" }) {
  const controller = useTextConversion();
  const [mode, setMode] = useState<UrlMode>("component");
  const encoding = operation === "encode";
  const transform = encoding ? encodeUrl : decodeUrl;

  function changeMode(value: UrlMode) {
    setMode(value);
    controller.update(controller.state.input, (input) => transform(input, value));
  }

  return (
    <TextConversionPanel
      operation={operation}
      title={encoding ? "URL 编码" : "URL 解码"}
      inputLabel={encoding ? "原始字符串" : "待解码内容"}
      outputLabel={encoding ? "URL 编码结果" : "字符串解码结果"}
      placeholder={encoding ? "输入要编码的字符串或链接…" : "粘贴含 %XX 转义的内容…"}
      inputClassName={encoding ? "" : "font-mono"}
      outputClassName={encoding ? "font-mono" : ""}
      controller={controller}
      onInput={(value) => controller.update(value, (input) => transform(input, mode))}
      settings={
        <RadioGroup
          aria-label="URL 转换模式"
          value={mode}
          onValueChange={changeMode}
          className="flex w-fit max-w-full flex-wrap gap-x-4 gap-y-2"
        >
          {([["component", "URL 组件"], ["url", "完整 URL"]] as const).map(([value, label]) => (
            <label key={value} className="flex min-h-8 min-w-0 cursor-pointer items-center gap-2 text-sm">
              <RadioGroupItem value={value} className="data-unchecked:border-muted-foreground/80" />
              {label}
            </label>
          ))}
        </RadioGroup>
      }
    />
  );
}

export default function UrlEncodeTool() {
  return (
    <section aria-label="URL 编解码工作区" className="grid items-start gap-8 md:grid-cols-2">
      <UrlPanel operation="encode" />
      <UrlPanel operation="decode" />
    </section>
  );
}
