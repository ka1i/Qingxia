"use client";

import { cn } from "@/lib/utils";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useToolboxPreferences } from "./preferences-provider";

export function FavoriteButton({
  id,
  name,
  className,
}: {
  id: string;
  name: string;
  className?: string;
}) {
  const { favorites, toggleFavorite } = useToolboxPreferences();
  const active = favorites.includes(id);
  const label = `${active ? "取消收藏" : "收藏"}${name}`;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className={cn("favorite-button relative z-10 h-9 w-9", className)}
            data-favorite-id={id}
            aria-label={label}
            aria-pressed={active}
            onClick={() => toggleFavorite(id)}
          />
        }
      >
        <Heart
          className={`size-4 ${active ? "fill-current text-primary" : "text-muted-foreground"}`}
          aria-hidden="true"
        />
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}
