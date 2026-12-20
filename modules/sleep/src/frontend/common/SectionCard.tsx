import { Card } from "@mosaic/ui/components/ui/card";
import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

/** A card with a titled head: what a screen is cut into */
export function SectionCard({
  icon: IconComponent,
  title,
  meta,
  actions,
  children,
}: {
  icon: Icon;
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="gap-3 p-4">
      <header className="flex flex-wrap items-center gap-2">
        <IconComponent
          weight="duotone"
          className="text-accent-text size-5 shrink-0"
          aria-hidden="true"
        />
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {meta && <span className="text-meta font-mono text-xs">{meta}</span>}
        {actions && <div className="ml-auto flex flex-wrap items-center gap-1">{actions}</div>}
      </header>
      {children}
    </Card>
  );
}
