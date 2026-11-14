"use client";

import Link from "next/link";
import { Clock3 } from "lucide-react";
import { getTool } from "@/lib/toolbox-data";
import { useToolboxPreferences } from "./preferences-provider";

export function RecentTools() {
  const { recent } = useToolboxPreferences();
  return (
    <section
      aria-label="最近访问"
      className="recent-tools mb-3 flex h-9 items-center gap-2 overflow-x-auto text-xs"
    >
      <span className="mr-1 flex shrink-0 items-center gap-1.5 text-muted-foreground">
        <Clock3 className="size-3.5" aria-hidden="true" />
        最近访问
      </span>
      {!recent.length && <span className="text-muted-foreground">打开工具后，会显示在这里</span>}
      {recent.slice(0, 6).map((id) => {
        const tool = getTool(id)!;
        return (
          <Link
            key={id}
            href={`/tools/${id}`}
            className="recent-link shrink-0 rounded-md px-2 py-1.5 transition-colors hover:text-primary"
          >
            {tool.name}
          </Link>
        );
      })}
    </section>
  );
}
