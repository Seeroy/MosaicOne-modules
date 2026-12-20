import { cn } from "@mosaic/ui/lib/utils";
import { type ReactNode, useId } from "react";

/** A control under its label */
export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string | undefined;
  className?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={cn("flex min-w-32 flex-1 flex-col gap-1", className)}>
      <label htmlFor={id} className="text-muted-foreground text-xs">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-meta text-xs">{hint}</p>}
    </div>
  );
}
