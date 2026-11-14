import type { Metadata } from "next";
import { FavoritesCatalog } from "@/components/toolbox/favorites-catalog";
import { CatalogViewSwitcher } from "@/components/toolbox/catalog-view-switcher";

export const metadata: Metadata = {
  title: "我的收藏",
  robots: { index: false, follow: true },
};
export default function FavoritesPage() {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-5 gap-y-3">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-2xl font-semibold tracking-tight">我的收藏</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            常用的工具，放在触手可及的地方。
          </p>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs text-muted-foreground">
            保存在当前浏览器
          </span>
          <CatalogViewSwitcher />
        </div>
      </div>
      <FavoritesCatalog />
    </>
  );
}
