import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "我的收藏",
  robots: { index: false, follow: true },
};

export default function FavoritesPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">我的收藏</h1>
      <p role="status" className="py-8 text-center text-sm text-muted-foreground">
        暂无收藏
      </p>
    </>
  );
}
