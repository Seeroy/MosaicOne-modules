import { cn } from "@mosaic/ui/lib/utils";
import type { WorkoutKind } from "../../shared/kinds.ts";
import { KIND_ICON } from "./kind-look.ts";

/** the square with the icon of a kind; a plan is outlined, what was done is filled */
export function KindMark({
  kind,
  planned = false,
  className,
}: {
  kind: WorkoutKind;
  planned?: boolean;
  className?: string;
}) {
  const IconComponent = KIND_ICON[kind];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "rounded-small grid size-10 shrink-0 place-items-center",
        planned
          ? "border-border-strong text-muted-foreground border border-dashed"
          : "bg-accent-soft text-accent-text",
        className,
      )}
    >
      <IconComponent weight="duotone" className="size-5" />
    </span>
  );
}
