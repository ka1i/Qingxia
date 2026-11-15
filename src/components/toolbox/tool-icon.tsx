import {
  ArrowLeftRight,
  Binary,
  Bot,
  CodeXml,
  Clapperboard,
  Hash,
  LibraryBig,
  Link,
  Palette,
  Scaling,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  clapperboard: Clapperboard,
  bot: Bot,
  arrows: ArrowLeftRight,
  palette: Palette,
  library: LibraryBig,
  binary: Binary,
  link: Link,
  scaling: Scaling,
  hash: Hash,
};
export function ToolIcon({
  name,
  className = "size-5",
}: {
  name: string;
  className?: string;
}) {
  const Icon = icons[name] ?? CodeXml;
  return <Icon aria-hidden="true" className={className} strokeWidth={1.7} />;
}
