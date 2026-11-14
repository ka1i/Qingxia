import { Suspense, type ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToolboxPreferencesProvider } from "./preferences-provider";
import { Header } from "./header";

export function ToolboxShell({ children }: { children: ReactNode }) {
  return (
    <ToolboxPreferencesProvider>
      <TooltipProvider delay={200}>
        <div className="toolbox-workspace min-h-dvh bg-background text-foreground [font-family:var(--font-sans),'PingFang_SC','Microsoft_YaHei',sans-serif] [&_button:not(:disabled)]:cursor-pointer [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-solid [&_a:focus-visible]:outline-foreground [&_a:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-solid [&_button:focus-visible]:outline-foreground [&_button:focus-visible]:outline-offset-4">
          <a
            href="#main-content"
            className="skip-link sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-sm focus:text-primary-foreground"
          >
            跳过导航，进入主要内容
          </a>
          <Suspense fallback={<div className="h-[51px] border-b bg-card" />}>
            <Header />
          </Suspense>
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1440px] px-6 lg:px-10 py-6 outline-none"
          >
            {children}
          </main>
        </div>
      </TooltipProvider>
    </ToolboxPreferencesProvider>
  );
}
