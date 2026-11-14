import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getCategory, getTool, tools } from "@/lib/toolbox-data";
import { FavoriteButton } from "@/components/toolbox/favorite-button";
import { VisitRecorder } from "@/components/toolbox/visit-recorder";
import { ToolContent } from "@/components/toolbox/tool-content";

export function generateStaticParams() {
  return tools.map((tool) => ({ slug: tool.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const tool = getTool((await params).slug);
  return { title: tool?.name ?? "工具不存在", description: tool?.description };
}
export default async function ToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const tool = getTool((await params).slug);
  if (!tool) notFound();
  const category = getCategory(tool.categoryId)!;
  return (
    <article className="tool-detail w-full" aria-labelledby="tool-heading">
      <VisitRecorder id={tool.id} />
      <nav
        aria-label="面包屑导航"
        className="mb-6 flex flex-wrap items-center gap-2 text-[13px] leading-[18px] text-muted-foreground"
      >
        <Link href="/" className="hover:text-primary">
          全部工具
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <Link href={`/tools/category/${category.id}`} className="hover:text-primary">
          {category.name}
        </Link>
        <ChevronRight className="size-3" aria-hidden="true" />
        <span aria-current="page" className="text-foreground">
          {tool.name}
        </span>
      </nav>
      <header>
        <div className="flex items-center gap-2">
          <h1 id="tool-heading" className="min-w-0 text-2xl font-semibold">
            {tool.name}
          </h1>
          <FavoriteButton id={tool.id} name={tool.name} />
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {tool.description}
        </p>
      </header>
      <ToolContent id={tool.id} />
    </article>
  );
}
