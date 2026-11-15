"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem, ComboboxList, ComboboxTrigger } from "@/components/ui/combobox";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@/components/ui/input-group";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { appendRequirement, buildPrompt, defaultFormat, getRequirementPresets, taskTags, tasks, type TaskId } from "./prompts";

const stylePresets = {
  角色: ["写实", "半写实", "二维动画", "三维动画", "水彩", "定格动画"],
  场景与道具: ["写实摄影", "电影质感", "二维动画", "三维渲染", "水墨", "水彩"],
  分镜: ["真人电影", "动画电影", "纪录片", "定格动画"],
};

export default function DramaPromptsTool() {
  const [taskId, setTaskId] = useState<TaskId>("character");
  const [context, setContext] = useState("");
  const [style, setStyle] = useState("");
  const [format, setFormat] = useState("");
  const [details, setDetails] = useState<Partial<Record<TaskId, string>>>({});
  const [feedback, setFeedback] = useState<{ text: string; state: "done" | "failed" } | null>(null);
  const [pending, setPending] = useState(false);
  const task = tasks.find(task => task.id === taskId)!;
  const styles = stylePresets[task.group];
  const output = buildPrompt(taskId, { context, style, format, detail: details[taskId] ?? "" });
  const framed = task.usesFrame;
  const copyState = feedback?.text === output ? feedback.state : null;
  async function copy() {
    const text = output;
    setPending(true);
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ text, state: "done" });
    } catch {
      setFeedback({ text, state: "failed" });
    } finally {
      setPending(false);
    }
  }
  return <section aria-label="短剧提示词编排" className="min-w-0">
    <div className="mb-6 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2 gap-y-3 sm:gap-x-5" aria-label="提示词任务">
      {(["角色", "场景与道具", "分镜"] as const).map(group => <div key={group} role="group" aria-label={`${group}任务`} className="col-span-2 grid grid-cols-subgrid items-start">
        <h2 className="pt-2.5 text-sm leading-6 font-semibold whitespace-nowrap sm:pt-1.5 sm:text-base">{group}</h2>
        <div className="flex min-w-0 flex-wrap gap-2 sm:gap-1.5">
          {tasks.filter(item => item.group === group).map(item => <Button key={item.id} variant={taskId === item.id ? "secondary" : "ghost"} aria-pressed={taskId === item.id} onClick={() => setTaskId(item.id)} className={`h-11 min-w-11 px-1 text-sm sm:h-9 sm:min-w-0 sm:px-3 ${taskId === item.id ? "font-semibold" : "font-normal text-muted-foreground hover:text-foreground"}`}>
            {item.label}
          </Button>)}
        </div>
      </div>)}
    </div>
    <div className="grid min-w-0 gap-6 lg:grid-cols-2 lg:gap-8">
      <div className="min-w-0 space-y-5">
        <h2 className="flex min-h-11 items-center text-lg font-semibold sm:min-h-9">{task.title}</h2>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="drama-context" className="text-sm font-medium">创作设定</label>
          <Textarea id="drama-context" value={context} onChange={e => setContext(e.target.value)} placeholder={task.hint} className="border-input bg-card dark:bg-card field-sizing-fixed min-h-48 resize-y px-3 py-3 text-base leading-7 sm:text-sm md:text-sm" />
        </div>
        <div className={framed ? "grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]" : ""}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="drama-style" className="text-sm font-medium">视觉风格 <span className="font-normal text-muted-foreground">（可选）</span></label>
            <Combobox items={styles} filter={null} inputValue={style} value={styles.includes(style) ? style : null}
              onInputValueChange={(value, details) => {
                // 关闭菜单会清理筛选输入；这里只接受用户编辑，保留自定义风格。
                if (details.reason === "input-change") setStyle(value);
              }} onValueChange={value => { if (value !== null) setStyle(value); }}>
              <ComboboxInput id="drama-style" placeholder="选择预设或输入自定义风格" showTrigger={false}
                className="h-11 w-full border-input bg-card dark:bg-card sm:h-10 [&_input]:h-full [&_input]:pl-3 [&_input]:text-base sm:[&_input]:text-sm md:[&_input]:text-sm [&_[data-slot=input-group-addon]:empty]:hidden">
                <InputGroupAddon align="inline-end" className="pr-1">
                  <InputGroupButton size="icon-sm" variant="ghost" render={<ComboboxTrigger aria-label="选择视觉风格预设" />} className="h-11 w-11 sm:size-8" />
                </InputGroupAddon>
              </ComboboxInput>
              <ComboboxContent className="min-w-(--anchor-width)">
                <ComboboxList aria-label="视觉风格预设">{styles.map(preset => <ComboboxItem key={preset} value={preset} className="min-h-11 pr-8 text-sm sm:min-h-10 data-selected:bg-secondary data-selected:font-medium">{preset}</ComboboxItem>)}</ComboboxList>
              </ComboboxContent>
            </Combobox>
          </div>
          {framed && <div className="flex flex-col gap-1.5">
            <span id="drama-format-label" className="text-sm font-medium">画幅</span>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" aria-labelledby="drama-format-label drama-format-value" className="h-11 w-full justify-between border-input bg-card text-base dark:bg-card sm:h-10 sm:text-sm" />}><span id="drama-format-value">{format || `默认 ${defaultFormat}`}</span><ChevronDown aria-hidden="true" /></DropdownMenuTrigger>
              <DropdownMenuContent align="start"><DropdownMenuRadioGroup value={format} onValueChange={setFormat}><DropdownMenuRadioItem value="" closeOnClick className="min-h-11 text-sm sm:min-h-9">默认 {defaultFormat}</DropdownMenuRadioItem>{["9:16", "16:9", "1:1", "4:3", "3:4", "2.39:1"].map(ratio => <DropdownMenuRadioItem key={ratio} value={ratio} closeOnClick className="min-h-11 text-sm sm:min-h-9">{ratio}</DropdownMenuRadioItem>)}</DropdownMenuRadioGroup></DropdownMenuContent>
            </DropdownMenu>
          </div>}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="drama-detail" className="text-sm font-medium">补充要求 <span className="font-normal text-muted-foreground">（可选）</span></label>
          <InputGroup className="border-input bg-card dark:bg-card">
            <InputGroupTextarea id="drama-detail" value={details[taskId] ?? ""} onChange={e => setDetails({ ...details, [taskId]: e.target.value })} placeholder="输入补充要求，或选择常用要求与标签" className="field-sizing-fixed min-h-28 resize-y px-3 py-3 text-base leading-7 sm:text-sm md:text-sm" />
            <InputGroupAddon align="block-end" className="justify-end gap-2 px-2 pb-2">
              <DropdownMenu>
                <DropdownMenuTrigger render={<InputGroupButton variant="ghost" size="sm" className="h-11 px-2 text-sm text-muted-foreground sm:h-8" />}><span>标签</span><ChevronDown aria-hidden="true" /></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {taskTags[taskId].map(tag => <DropdownMenuItem key={tag} disabled={details[taskId]?.includes(tag)} onClick={() => setDetails(current => ({ ...current, [taskId]: appendRequirement(current[taskId] ?? "", tag) }))} className="min-h-11 text-sm sm:min-h-10">{tag}</DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger render={<InputGroupButton variant="ghost" size="sm" className="h-11 px-2 text-sm text-muted-foreground sm:h-8" />}><span>常用要求</span><ChevronDown aria-hidden="true" /></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {getRequirementPresets(taskId).map(preset => <DropdownMenuItem key={preset.label} disabled={details[taskId]?.includes(preset.text)} onClick={() => setDetails(current => ({ ...current, [taskId]: appendRequirement(current[taskId] ?? "", preset.text) }))} className="min-h-11 text-sm sm:min-h-10">{preset.label}</DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
            </InputGroupAddon>
          </InputGroup>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 sm:min-h-9">
          <label htmlFor="drama-output" className="text-lg font-semibold">提示词</label>
          <Button className="h-11 text-sm sm:h-9" onClick={copy} disabled={!output || pending}>{copyState === "done" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{pending ? "复制中…" : copyState === "done" ? "已复制" : "复制提示词"}</Button>
        </div>
        <Textarea id="drama-output" readOnly value={output} placeholder="填写创作设定后，在这里查看提示词" className="border-border bg-muted/50 dark:bg-muted/50 field-sizing-fixed min-h-80 flex-1 resize-y px-4 py-3 text-base leading-7 sm:text-sm md:text-sm lg:min-h-[29rem]" />
        <p role="status" className={copyState === "failed" ? "text-sm text-destructive" : "sr-only"}>{copyState === "failed" ? "复制失败，请重试或手动选择提示词。" : copyState === "done" ? "已复制提示词" : ""}</p>
      </div>
    </div>
  </section>;
}
