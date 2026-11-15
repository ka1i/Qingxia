"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const toolComponents: Partial<Record<string, ComponentType>> = {
  "drama-prompts": dynamic(() => import("@/tools/drama-prompts/tool"), {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-muted-foreground">正在加载工具…</p>,
  }),
  "prompt-library": dynamic(() => import("@/tools/prompt-library/tool"), {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-muted-foreground">正在加载工具…</p>,
  }),
  "token-count": dynamic(() => import("@/tools/token-count/tool"), {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-muted-foreground">正在加载工具…</p>,
  }),
  base64: dynamic(() => import("@/tools/base64/tool"), {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-muted-foreground">正在加载工具…</p>,
  }),
  "url-encode": dynamic(() => import("@/tools/url-encode/tool"), {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-muted-foreground">正在加载工具…</p>,
  }),
  aspect: dynamic(() => import("@/tools/aspect/tool"), {
    ssr: false,
    loading: () => <p role="status" className="text-sm text-muted-foreground">正在加载工具…</p>,
  }),
};

export function ToolContent({ id }: { id: string }) {
  const Tool = toolComponents[id];
  return (
    <div className="mt-6">
      {Tool ? <Tool key={id} /> : <p className="text-sm text-muted-foreground">功能暂未实现</p>}
    </div>
  );
}
