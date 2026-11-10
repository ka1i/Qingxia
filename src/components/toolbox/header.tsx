"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Heart } from "lucide-react";
import { ThemeSelector } from "@/components/theme-selector";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { ToolSearch } from "./tool-search";

export function Header() {
  const pathname = usePathname();
  return <HeaderContents key={pathname} pathname={pathname} />;
}
function HeaderContents({ pathname }: { pathname: string }) {
  const [searchOpen, setSearchOpen] = useState(false);
  return (
    <header className="toolbox-header sticky top-0 z-40 h-[51px] shrink-0 border-b bg-card">
      <div className="mx-auto w-full max-w-[1440px] px-6 lg:px-10 flex h-full items-center gap-3 lg:gap-4 min-[90rem]:gap-6">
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
        <div className="flex-1" aria-hidden="true" />
        <div className="flex shrink-0 items-center gap-1.5">
          <ToolSearch open={searchOpen} onOpenChange={setSearchOpen} />
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  nativeButton={false}
                  render={<Link href="/favorites" />}
                  variant="ghost"
                  size="icon"
                  className={`relative ml-1 size-10 ${pathname === "/favorites" ? "text-primary" : "text-muted-foreground"}`}
                  aria-label="我的收藏"
                />
              }
            >
              <Heart className="size-[18px]" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent side="bottom">我的收藏</TooltipContent>
          </Tooltip>
          <ThemeSelector className="size-10 text-muted-foreground" />
        </div>
      </div>
    </header>
  );
}
