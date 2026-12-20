import { useLocale, useT } from "@mosaic/sdk/frontend";
import { cn } from "@mosaic/ui/lib/utils";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { formatChange } from "../../shared/duration.ts";

/** smaller changes than this are the noise of a day */
const STILL_MINUTES = 5;

/** minutes a day against before; more screen is neither good nor bad, so it wears no status colour */
export function ChangeNote({ change, className }: { change: number; className?: string }) {
  const t = useT();
  const locale = useLocale();
  const still = Math.abs(change) < STILL_MINUTES;
  const Arrow = still ? ArrowRight : change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("text-meta inline-flex items-center gap-1 font-mono text-xs", className)}>
      <Arrow weight="bold" aria-hidden="true" />
      {still ? t("change.same") : formatChange(change, locale)}
    </span>
  );
}
