import Link from "next/link";
import type { ToolboxTool } from "@/lib/toolbox-data";
import {
  Card,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { ToolIcon } from "./tool-icon";
import { FavoriteButton } from "./favorite-button";

function ToolCard({ tool }: { tool: ToolboxTool }) {
  return (
    <Card
      role="article"
      className="tool-card group has-[.tool-card-link:focus-visible]:outline-2 has-[.tool-card-link:focus-visible]:outline-solid has-[.tool-card-link:focus-visible]:outline-foreground has-[.tool-card-link:focus-visible]:outline-offset-[3px] relative min-w-0 gap-0 py-3 transition-colors hover:ring-foreground/25"
      data-tool-id={tool.id}
    >
      <CardHeader className="flex items-start gap-2.5 px-3">
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
          <ToolIcon name={tool.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="pr-9 text-sm font-medium leading-[22px]">
            <Link
              href={`/tools/${tool.id}`}
              className="tool-card-link focus-visible:[outline:none]! after:absolute after:inset-0 after:rounded-lg"
              aria-label={`打开${tool.name}`}
            >
              {tool.name}
            </Link>
          </h2>
          <CardDescription className="mt-1.5 line-clamp-2 text-[13px] leading-5">
            {tool.description}
          </CardDescription>
        </div>
      </CardHeader>
      <div className="absolute right-1 top-1 z-10">
        <FavoriteButton id={tool.id} name={tool.name} />
      </div>
    </Card>
  );
}
export function ToolGrid({ items }: { items: ToolboxTool[] }) {
  return (
    <div className="tool-grid grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((tool) => (
        <ToolCard key={tool.id} tool={tool} />
      ))}
    </div>
  );
}
