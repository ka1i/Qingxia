import Link from "next/link";
import { categories, tools } from "@/lib/toolbox-data";
import { buttonVariants } from "@/components/ui/button";
import { ToolIcon } from "./tool-icon";

export function CategoryLinks({ active = "all" }: { active?: string }) {
  return (
    <nav
      className="category-links flex flex-wrap gap-2"
      aria-label="按分类浏览"
    >
      <Link
        href="/"
        aria-current={active === "all" ? "page" : undefined}
        className={buttonVariants({
          variant: active === "all" ? "secondary" : "ghost",
          size: "lg",
        })}
      >
        全部工具
        <span className="ml-1 text-current opacity-80">{tools.length}</span>
      </Link>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`/tools/category/${category.id}`}
          aria-current={active === category.id ? "page" : undefined}
          className={buttonVariants({
            variant: active === category.id ? "secondary" : "ghost",
            size: "lg",
          })}
        >
          <ToolIcon name={category.icon} className="size-3.5" />
          {category.name}
          <span className="ml-1 text-current opacity-80">
            {tools.filter((tool) => tool.categoryId === category.id).length}
          </span>
        </Link>
      ))}
    </nav>
  );
}
