import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[60dvh] flex-col items-center justify-center text-center">
      <span className="mb-6 rounded-2xl border bg-card p-5 text-muted-foreground">
        <SearchX className="size-8" strokeWidth={1.4} aria-hidden="true" />
      </span>
      <p className="mb-2 text-xs tracking-widest text-muted-foreground">404</p>
      <h1 className="text-2xl font-semibold">这个页面没有找到</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        入口可能已经变更，请返回首页。
      </p>
      <Link href="/" className="inline-flex items-center gap-[7px] text-[13px] font-medium text-primary hover:underline hover:underline-offset-4 mt-7">
        <ArrowLeft className="size-4" aria-hidden="true" />
        返回首页
      </Link>
    </div>
  );
}
