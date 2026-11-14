import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, getCategory, tools } from "@/lib/toolbox-data";
import { CategoryLinks } from "@/components/toolbox/category-links";
import { ToolCollection } from "@/components/toolbox/tool-collection";
import { CatalogViewSwitcher } from "@/components/toolbox/catalog-view-switcher";

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const category = getCategory((await params).slug);
  return {
    title: category?.name ?? "分类不存在",
    description: category?.description,
  };
}
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const category = getCategory((await params).slug);
  if (!category) notFound();
  const items = tools.filter((tool) => tool.categoryId === category.id);
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-5">
        <div className="flex min-w-0 items-baseline gap-3">
          <h1 className="shrink-0 text-2xl font-semibold tracking-tight">
            {category.name}
          </h1>
          <p className="truncate text-sm text-muted-foreground" title={category.description}>
            {category.description}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs text-muted-foreground">
            {items.length} 个工具
          </span>
          <CatalogViewSwitcher />
        </div>
      </div>
      <div className="mb-4">
        <CategoryLinks active={category.id} />
      </div>
      <ToolCollection items={items} />
    </>
  );
}
