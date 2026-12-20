import { Card } from "@mosaic/ui/components/ui/card";
import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

export function EmptyNote({
  icon: IconComponent,
  title,
  text,
  action,
}: {
  icon: Icon;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <Card className="items-center gap-2 px-6 py-10 text-center text-sm">
      <IconComponent weight="duotone" className="text-accent-text size-8" aria-hidden="true" />
      <p className="font-medium">{title}</p>
      <p className="text-muted-foreground max-w-prose">{text}</p>
      {action}
    </Card>
  );
}
