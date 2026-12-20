import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { shiftMonth } from "../../shared/days.ts";
import { monthTitle } from "./format.ts";

/** Walks the months back from the current one; nothing is recorded ahead */
export function MonthSwitcher({
  month,
  current,
  onChange,
}: {
  month: string;
  current: string;
  onChange: (month: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="pointer-coarse:size-11"
        aria-label={t("month.previous")}
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        <CaretLeft />
      </Button>
      <p aria-live="polite" className="min-w-36 text-center text-sm font-medium">
        {monthTitle(month, locale)}
      </p>
      <Button
        variant="ghost"
        size="icon"
        className="pointer-coarse:size-11"
        aria-label={t("month.next")}
        disabled={month >= current}
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <CaretRight />
      </Button>
    </div>
  );
}
