"use client";

import { LayoutGrid, ListTree } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useToolboxPreferences } from "./preferences-provider";

export function CatalogViewSwitcher() {
  const { view, setView } = useToolboxPreferences();
  return (
    <ToggleGroup
      aria-label="工具目录视图"
      multiple={false}
      value={[view]}
      onValueChange={(values) => {
        const next = values[0];
        if (next === "cards" || next === "categories") setView(next);
      }}
      variant="outline"
      size="lg"
      spacing={0}
    >
      <ToggleGroupItem value="cards" aria-label="卡片视图">
        <LayoutGrid aria-hidden="true" />
        卡片
      </ToggleGroupItem>
      <ToggleGroupItem value="categories" aria-label="分类视图">
        <ListTree aria-hidden="true" />
        分类
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
