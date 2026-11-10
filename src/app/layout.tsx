import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ToolboxShell } from "@/components/toolbox/shell";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";
import { cn } from "@/lib/utils";

const geistHeading = Geist({
  subsets: ["latin"],
  variable: "--font-heading",
});

const fontSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: {
    default: "轻匣 · Qingxia",
    template: "%s · 轻匣",
  },
  description: "轻匣 Qingxia，一站式在线工具箱。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={cn(
        "h-full",
        "antialiased",
        fontSans.variable,
        "font-sans",
        geistMono.variable,
        geistHeading.variable,
      )}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider><ToolboxShell>{children}</ToolboxShell></ThemeProvider>
      </body>
    </html>
  );
}
