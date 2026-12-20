import { cn } from "@mosaic/ui/lib/utils";

export function Dot({ fill }: { fill: string }) {
  return <span className={cn("size-2 shrink-0 rounded-full", fill)} aria-hidden="true" />;
}
