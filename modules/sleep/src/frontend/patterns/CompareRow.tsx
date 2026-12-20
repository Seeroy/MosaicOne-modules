import { useLocale } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import type { SideView } from "../../shared/contract.ts";
import { formatMinutes } from "../../shared/duration.ts";

/** One side of a comparison: its sleep as a bar on the scale both sides share */
export function CompareRow({
  name,
  side,
  longest,
  strong,
  detail,
}: {
  name: string;
  side: SideView;
  longest: number;
  strong: boolean;
  detail: string;
}) {
  const locale = useLocale();
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px]">
        <span className={strong ? "font-medium" : "text-muted-foreground"}>{name}</span>
        <span className="font-mono font-medium whitespace-nowrap">
          {formatMinutes(side.asleep, locale)}
        </span>
      </div>
      <div className="bg-track h-2 overflow-hidden rounded-full" aria-hidden="true">
        <div
          className={cn("h-full rounded-full", strong ? "bg-chart" : "bg-meta")}
          style={{ width: `${(side.asleep / longest) * 100}%` }}
        />
      </div>
      <p className="text-muted-foreground font-mono text-xs">{detail}</p>
    </div>
  );
}
