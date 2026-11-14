"use client";

import { Button } from "@/components/ui/button";

export default function ToolError() {
  return (
    <section aria-labelledby="tool-error-title" className="space-y-3">
      <h1 id="tool-error-title" className="text-xl font-semibold">工具暂时无法加载</h1>
      <p className="text-sm text-muted-foreground">请重新加载页面后再试。</p>
      <Button size="lg" onClick={() => window.location.reload()}>重新加载</Button>
    </section>
  );
}
