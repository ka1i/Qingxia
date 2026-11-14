"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { ChevronDown, Heart } from "lucide-react";
import { ThemeSelector } from "@/components/theme-selector";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { categories, tools } from "@/lib/toolbox-data";
import { useToolboxPreferences } from "./preferences-provider";
import { ToolSearch } from "./tool-search";

export function Header() {
  const pathname = usePathname();
  return <HeaderContents key={pathname} pathname={pathname} />;
}
function HeaderContents({ pathname }: { pathname: string }) {
  const [active, setActive] = useState<string | null>(null);
  const onSearchOpen = useCallback(
    (open: boolean) =>
      setActive((current) =>
        open ? "search" : current === "search" ? null : current,
      ),
    [],
  );
  const { favorites } = useToolboxPreferences();
  return (
    <header className="toolbox-header sticky top-0 z-40 min-h-[51px] shrink-0 border-b bg-card">
      <div className="mx-auto w-full max-w-[1440px] px-6 lg:px-10 flex min-h-[50px] flex-wrap items-center gap-x-3 gap-y-1 lg:gap-4 min-[90rem]:gap-6">
        <Link
          href="/"
          aria-label="轻匣，返回全部工具"
          className="brand-link flex shrink-0 items-center gap-2.5 rounded-md"
        >
          <Image
            src="/favicon.ico"
            alt=""
            width={32}
            height={32}
            loading="eager"
            unoptimized
            className="size-8 shrink-0 object-contain"
          />
          <span className="text-xl font-semibold tracking-tight">
            轻匣
            <span className="brand-subtitle ml-2 hidden min-[90rem]:inline text-xs font-normal tracking-normal text-muted-foreground">
              Qingxia
            </span>
          </span>
        </Link>
        <nav
          aria-label="工具分类导航"
          className="flex min-w-0 flex-1 self-stretch items-center gap-0.5 overflow-x-auto overscroll-x-contain"
        >
          {categories.map((category) => {
            const categoryTools = tools.filter(
              (tool) => tool.categoryId === category.id,
            );
            return (
              <Popover
                key={category.id}
                open={active === category.id}
                onOpenChange={(open) =>
                  setActive((current) =>
                    open ? category.id : current === category.id ? null : current,
                  )
                }
              >
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      className={`nav-trigger rounded-none relative flex h-full shrink-0 items-center gap-1 px-1.5 min-[75rem]:px-2 min-[90rem]:px-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-160 hover:bg-muted hover:text-foreground ${active === category.id ? "bg-muted text-foreground" : "text-muted-foreground"}`}
                    />
                  }
                >
                  {category.name}
                  <ChevronDown
                    className={`size-3.5 text-muted-foreground transition-transform ${active === category.id ? "rotate-180" : ""}`}
                    aria-hidden="true"
                  />
                </PopoverTrigger>
                <PopoverContent
                  sideOffset={10}
                  align="start"
                  className="mega-menu [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-solid [&_a:focus-visible]:outline-foreground [&_a:focus-visible]:-outline-offset-2 max-h-[calc(100dvh-100px)] w-60 max-w-[calc(100vw-48px)] gap-0 overflow-y-auto overscroll-contain p-3"
                >
                  <PopoverTitle className="sr-only">
                    {category.name}
                  </PopoverTitle>
                  <nav aria-label={`${category.name}目录`}>
                    <ul>
                      {categoryTools.map((tool) => (
                        <li key={tool.id}>
                          <Link
                            href={`/tools/${tool.id}`}
                            className="flex min-h-8 items-center rounded px-2 text-[13px] text-foreground transition-colors hover:bg-muted focus-visible:bg-muted"
                            onClick={() => setActive(null)}
                          >
                            {tool.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </PopoverContent>
              </Popover>
            );
          })}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <ToolSearch open={active === "search"} onOpenChange={onSearchOpen} />
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  nativeButton={false}
                  render={<Link href="/favorites" />}
                  variant="ghost"
                  size="icon"
                  className={`relative ml-1 size-10 ${pathname === "/favorites" ? "text-primary" : "text-muted-foreground"}`}
                  aria-label={
                    favorites.length
                      ? `我的收藏，${favorites.length} 个工具`
                      : "我的收藏"
                  }
                />
              }
            >
              <Heart className="size-[18px]" aria-hidden="true" />
              {favorites.length > 0 && (
                <span className="absolute top-0.5 right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] leading-4 text-primary-foreground">
                  {favorites.length}
                </span>
              )}
            </TooltipTrigger>
            <TooltipContent side="bottom">我的收藏</TooltipContent>
          </Tooltip>
          <ThemeSelector className="size-10 text-muted-foreground" />
        </div>
      </div>
    </header>
  );
}
