import { Card } from "@mosaic/ui/components/ui/card";
import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

/** one measure of the car: its name, a large figure and a small shape of how it went */
export function PaceTile({
  icon: IconComponent,
  label,
  value,
  note,
  onClick,
  children,
}: {
  icon: Icon;
  label: string;
  value: string;
  note: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Card className="min-w-0 p-0">
      <button
        type="button"
        onClick={onClick}
        className="hover:bg-track focus-visible:ring-ring flex h-full min-w-0 flex-col gap-1 p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset"
      >
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <IconComponent weight="duotone" className="text-accent-text size-4" aria-hidden="true" />
          {label}
        </span>
        <span className="font-mono text-2xl font-semibold tracking-tight tabular-nums">
          {value}
        </span>
        <span className="text-meta line-clamp-2 min-h-8 text-xs">{note}</span>
        <span className="block w-full">{children}</span>
      </button>
    </Card>
  );
}
