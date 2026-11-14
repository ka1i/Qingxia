"use client";

import type { ReactNode } from "react";
import { useToolboxPreferences } from "./preferences-provider";

export function CatalogResults({
  cards,
  categories,
}: {
  cards: ReactNode;
  categories: ReactNode;
}) {
  const { view } = useToolboxPreferences();
  return (
    <div data-catalog-view={view}>
      {view === "categories" ? categories : cards}
    </div>
  );
}
