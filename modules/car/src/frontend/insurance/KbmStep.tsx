import { cn } from "@mosaic/ui/lib/utils";

/** one bonus-malus class with when it holds */
export function KbmStep({
  figure,
  note,
  present = false,
}: {
  figure: string;
  note: string;
  present?: boolean;
}) {
  return (
    <span
      className={cn(
        "rounded-control flex min-w-0 flex-1 flex-col items-center px-2 py-2 text-center",
        present ? "bg-accent-soft" : "bg-track",
      )}
    >
      <span className="text-lg leading-tight font-semibold tabular-nums">{figure}</span>
      <span className="text-muted-foreground text-[11px] tabular-nums">{note}</span>
    </span>
  );
}
