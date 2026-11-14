"use client";

import { useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { getTool } from "@/lib/toolbox-data";
import { ToolCollection } from "./tool-collection";
import { useToolboxPreferences } from "./preferences-provider";

export function FavoritesCatalog() {
  const { favorites, hydrated } = useToolboxPreferences();
  const region = useRef<HTMLDivElement>(null);
  const removedIndex = useRef<number | null>(null);
  useLayoutEffect(() => {
    const index = removedIndex.current;
    if (index === null) return;
    removedIndex.current = null;
    const buttons = region.current?.querySelectorAll<HTMLButtonElement>(
      "button[data-favorite-id]",
    );
    const next = buttons?.length
      ? buttons[Math.min(index, buttons.length - 1)]
      : region.current?.querySelector<HTMLAnchorElement>('a[href="/"]');
    next?.focus();
  }, [favorites]);
  return (
    <div
      ref={region}
      onClickCapture={(event) => {
        const button = (event.target as Element).closest<HTMLButtonElement>(
          "button[data-favorite-id]",
        );
        if (
          !button ||
          button !== document.activeElement ||
          button.getAttribute("aria-pressed") !== "true"
        )
          return;
        const buttons = region.current?.querySelectorAll(
          "button[data-favorite-id]",
        );
        if (buttons) removedIndex.current = Array.from(buttons).indexOf(button);
      }}
    >
      {!hydrated ? (
        <div
          role="status"
          aria-label="正在读取收藏"
          className="min-h-80 rounded-xl border bg-card p-6"
        >
          <span className="text-sm text-muted-foreground">正在读取收藏…</span>
        </div>
      ) : favorites.length ? (
        <ToolCollection items={favorites.map((id) => getTool(id)!)} />
      ) : (
        <FavoritesEmptyState />
      )}
    </div>
  );
}

function FavoritesEmptyState() {
  return (
    <div className="flex min-h-80 flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-14 text-center">
      <span className="mb-5 rounded-2xl bg-muted p-4 text-muted-foreground">
        <Heart className="size-7" strokeWidth={1.4} aria-hidden="true" />
      </span>
      <h2 className="text-lg font-semibold">把常用工具放在这里</h2>
      <p className="mt-2 max-w-sm text-sm leading-7 text-muted-foreground">
        点击工具旁的爱心，下次就能更快找到它。
      </p>
      <Link className="inline-flex items-center gap-[7px] text-[13px] font-medium text-primary hover:underline hover:underline-offset-4 mt-6" href="/">
        浏览工具目录
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
