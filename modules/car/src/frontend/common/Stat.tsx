import { Card } from "@mosaic/ui/components/ui/card";
import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

export function Stat({
  icon: IconComponent,
  label,
  value,
  hint,
  children,
}: {
  icon: Icon;
  label: string;
  value: string;
  hint?: string | undefined;
  children?: ReactNode;
}) {
  return (
    <Card className="gap-1 p-4">
      <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
        <IconComponent weight="duotone" className="text-accent-text size-4" aria-hidden="true" />
        {label}
      </p>
      <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="text-meta text-xs">{hint}</p>}
      {children}
    </Card>
  );
}
