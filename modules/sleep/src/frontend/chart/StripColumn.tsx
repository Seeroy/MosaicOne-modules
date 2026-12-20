import { useLocale } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import type { NightView } from "../../shared/contract.ts";
import { weekdayShort } from "../common/dates.ts";
import { type Axis, percent, placeOf } from "./axis.ts";

/** One morning of the strip: a bar from going to bed to getting up, the score under it */
export function StripColumn({
  date,
  said,
  night,
  axis,
  latest,
  onOpen,
}: {
  date: string;
  /** all that is told about the morning */
  said: string;
  night: NightView | undefined;
  axis: Axis;
  latest: boolean;
  onOpen: (id: string) => void;
}) {
  const locale = useLocale();
  const place = night ? placeOf(night) : null;
  const body = (
    <>
      {place && (
        <span
          data-anchor=""
          className={cn(
            "bg-chart absolute left-1/2 w-full max-w-6 -translate-x-1/2 rounded-[6px] transition-[top,height] duration-300 motion-reduce:transition-none",
            !latest && "opacity-80",
          )}
          style={{
            top: `${percent(axis, place.top)}%`,
            height: `${percent(axis, place.bottom) - percent(axis, place.top)}%`,
          }}
        />
      )}
      {/* a night told only by its length has no place on a clock */}
      {night && !place && (
        <span
          data-anchor=""
          className="border-chart absolute top-1/2 left-1/2 h-16 w-full max-w-6 -translate-x-1/2 -translate-y-1/2 rounded-[6px] border-2 border-dashed"
        />
      )}
    </>
  );
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
      {night ? (
        <button
          type="button"
          data-mark={date}
          aria-label={said}
          onClick={() => onOpen(night.id)}
          className="rounded-small focus-visible:ring-ring relative h-48 w-full cursor-pointer outline-none hover:bg-[color-mix(in_oklab,var(--fg)_4%,transparent)] focus-visible:ring-2"
        >
          {body}
        </button>
      ) : (
        <span data-mark={date} className="relative block h-48 w-full">
          <span className="sr-only">{said}</span>
        </span>
      )}
      <span aria-hidden="true" className="text-meta font-mono text-[10px]">
        {weekdayShort(date, locale)}
      </span>
      <span aria-hidden="true" className="font-mono text-xs font-medium tabular-nums">
        {night ? night.quality.score : "-"}
      </span>
    </li>
  );
}
