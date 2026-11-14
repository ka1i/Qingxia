import Link from "next/link";
import { groupToolsByCategory, sortToolsByName, type ToolboxTool } from "@/lib/toolbox-data";
import { CatalogResults } from "./catalog-results";
import { FavoriteButton } from "./favorite-button";
import { ToolGrid } from "./tool-card";
import { ToolIcon } from "./tool-icon";

export function ToolCollection({ items }: { items: ToolboxTool[] }) {
  const sortedItems = sortToolsByName(items);
  return (
    <CatalogResults
      cards={<ToolGrid items={sortedItems} />}
      categories={<ToolCategoryGroups items={sortedItems} />}
    />
  );
}

function ToolCategoryGroups({ items }: { items: ToolboxTool[] }) {
  const groups = groupToolsByCategory(items);
  return (
    <div className="tool-category-grid grid gap-4">
      {groups.map(({ category, tools }) => (
        <section
          key={category.id}
          aria-label={category.name}
          data-tool-category={category.id}
          className="tool-category-row grid grid-cols-1 items-start gap-1 md:grid-cols-[132px_minmax(0,1fr)] md:gap-6"
        >
          <div className="flex min-h-9 items-center gap-2 px-1">
            <span className="text-muted-foreground">
              <ToolIcon name={category.icon} className="size-4" />
            </span>
            <h2 className="text-[13px] font-medium">
              <Link
                href={`/tools/category/${category.id}`}
                className="rounded hover:underline underline-offset-4"
              >
                {category.name}
              </Link>
            </h2>
            <span className="text-xs text-muted-foreground">
              {tools.length}
            </span>
          </div>
          <ul className="grid grid-cols-1 gap-x-4 gap-y-0 min-[30rem]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {tools.map((tool) => (
              <li
                key={tool.id}
                className="tool-list-row has-[.tool-list-link:focus-visible]:outline-2 has-[.tool-list-link:focus-visible]:outline-solid has-[.tool-list-link:focus-visible]:outline-foreground has-[.tool-list-link:focus-visible]:outline-offset-[3px] relative flex min-h-9 items-center gap-2 rounded-md px-1 py-1 transition-colors hover:bg-muted/60"
                data-tool-id={tool.id}
              >
                <ToolIcon
                  name={tool.icon}
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <div className="min-w-0">
                  <h3 className="text-[13px] font-medium">
                    <Link
                      href={`/tools/${tool.id}`}
                      className="tool-list-link focus-visible:[outline:none]! after:absolute after:inset-0 after:rounded-md"
                      aria-label={`打开${tool.name}`}
                      title={`${tool.name} · ${tool.description}`}
                    >
                      {tool.name}
                    </Link>
                  </h3>
                </div>
                <FavoriteButton id={tool.id} name={tool.name} className="-ml-1 h-7 w-6 shrink-0 [&_svg]:size-3.5" />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
