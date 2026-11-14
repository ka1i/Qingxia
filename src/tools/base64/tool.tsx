"use client";

import { useId, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { TextConversionPanel, useTextConversion } from "@/components/toolbox/text-converter";
import type { Base64Alphabet, StringEncodingOptions } from "./codec";
import { convert } from "./conversion";

type EncodingPreferences = StringEncodingOptions & { omitPadding: boolean };

function AlphabetSelector({ value, onChange }: { value: Base64Alphabet; onChange: (value: Base64Alphabet) => void }) {
  return (
    <RadioGroup
      aria-label="Base64 格式"
      value={value}
      onValueChange={onChange}
      className="flex w-fit max-w-full flex-wrap gap-x-4 gap-y-2"
    >
      {([["base64", "标准 Base64"], ["base64url", "Base64URL"]] as const).map(([alphabet, label]) => (
        <label
          key={alphabet}
          className="flex min-h-8 min-w-0 cursor-pointer items-center gap-2 text-sm"
        >
          <RadioGroupItem value={alphabet} className="data-unchecked:border-muted-foreground/80" />
          {label}
        </label>
      ))}
    </RadioGroup>
  );
}

function EncodingPanel() {
  const controller = useTextConversion();
  const [options, setOptions] = useState<EncodingPreferences>({ format: "base64", omitPadding: false });
  const dataUrl = options.format === "data-url";
  const optionsHintId = useId();
  const restriction = dataUrl
    ? "Data URL 固定使用标准 Base64，并保留补位。"
    : options.format === "base64url" ? "Data URL 仅支持标准 Base64。" : "";

  function changeOptions(nextOptions: EncodingPreferences) {
    setOptions(nextOptions);
    controller.update(controller.state.input, (input, signal) => convert(input, { operation: "encode", options: nextOptions }, signal));
  }

  return (
    <TextConversionPanel
      operation="encode"
      title="字符串转 Base64"
      inputLabel="字符串"
      outputLabel="Base64 编码结果"
      placeholder="输入要编码的 UTF-8 字符串…"
      outputClassName="font-mono"
      controller={controller}
      onInput={(value) => controller.update(value, (input, signal) => convert(input, { operation: "encode", options }, signal))}
      settings={<div className="space-y-2 md:min-h-24">
        <AlphabetSelector
          value={options.format === "base64url" ? "base64url" : "base64"}
          onChange={(format) => changeOptions({ format, omitPadding: options.omitPadding })}
        />
        <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
          <legend className="sr-only">编码输出选项</legend>
          <label className={`flex min-h-8 items-center gap-2 ${dataUrl ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer"}`}>
            <Checkbox
              className="data-unchecked:border-muted-foreground/80"
              checked={!dataUrl && options.omitPadding}
              disabled={dataUrl}
              aria-describedby={dataUrl ? optionsHintId : undefined}
              onCheckedChange={(omitPadding) => changeOptions({ ...options, omitPadding })}
            />
            省略补位 =
          </label>
          <label className={`flex min-h-8 items-center gap-2 ${options.format === "base64url" ? "cursor-not-allowed text-muted-foreground" : "cursor-pointer"}`}>
            <Checkbox
              className="data-unchecked:border-muted-foreground/80"
              checked={dataUrl}
              disabled={options.format === "base64url"}
              aria-describedby={options.format === "base64url" ? optionsHintId : undefined}
              onCheckedChange={(checked) => changeOptions({ format: checked ? "data-url" : "base64", omitPadding: options.omitPadding })}
            />
            输出 Data URL
          </label>
        </fieldset>
        {restriction && <p id={optionsHintId} className="text-xs leading-4 text-muted-foreground">{restriction}</p>}
      </div>}
    />
  );
}

function DecodingPanel() {
  const controller = useTextConversion();
  const [alphabet, setAlphabet] = useState<Base64Alphabet>("base64");

  return (
    <TextConversionPanel
      operation="decode"
      title="Base64 转字符串"
      inputLabel="Base64"
      outputLabel="字符串解码结果"
      placeholder="粘贴要解码的 Base64 或 Data URL…"
      inputClassName="font-mono"
      controller={controller}
      onInput={(value) => controller.update(value, (input, signal) => convert(input, { operation: "decode", alphabet }, signal))}
      settings={
        <div className="md:min-h-24">
          <AlphabetSelector value={alphabet} onChange={(value) => {
            setAlphabet(value);
            controller.update(controller.state.input, (input, signal) => convert(input, { operation: "decode", alphabet: value }, signal));
          }} />
        </div>
      }
    />
  );
}

export default function Base64Tool() {
  return (
    <section aria-label="Base64 编解码工作区" className="grid items-start gap-8 md:grid-cols-2">
      <EncodingPanel />
      <DecodingPanel />
    </section>
  );
}
