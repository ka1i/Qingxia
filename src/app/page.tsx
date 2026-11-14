import type { Metadata } from "next";
import { CategoryLinks } from "@/components/toolbox/category-links";
import { RecentTools } from "@/components/toolbox/recent-tools";
import { CatalogViewSwitcher } from "@/components/toolbox/catalog-view-switcher";
import { ToolCollection } from "@/components/toolbox/tool-collection";
import { tools } from "@/lib/toolbox-data";

export const metadata: Metadata = {
  description: `浏览轻匣的全部 ${tools.length} 个工具入口，按分类找到适合当前任务的工具。`,
};

export default function Home() {
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-5">
        <h1 className="text-2xl font-semibold tracking-tight">全部工具</h1>
        <CatalogViewSwitcher />
      </div>
      <RecentTools />
      <div className="mb-4">
        <CategoryLinks />
      </div>
      <ToolCollection items={tools} />
    </>
  );
}
