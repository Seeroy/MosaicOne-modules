import { cn } from "@mosaic/ui/lib/utils";

/** The mark that carries the colour of a series beside its name */
export function Dot({ fill }: { fill: string }) {
  return <span className={cn("rounded-small size-2.5 shrink-0", fill)} aria-hidden="true" />;
}
