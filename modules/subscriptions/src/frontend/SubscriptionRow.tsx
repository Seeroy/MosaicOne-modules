import { useT } from "@mosaic/sdk/frontend";
import { Button } from "@mosaic/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@mosaic/ui/components/ui/dropdown-menu";
import { cn } from "@mosaic/ui/lib/utils";
import {
  Archive,
  ArrowCounterClockwise,
  DotsThree,
  PencilSimple,
  Receipt,
} from "@phosphor-icons/react";
import { progressOf, remainingBalance } from "../dates.ts";
import { useFormat } from "./format.ts";
import { Mark } from "./Mark.tsx";
import type { Row } from "./model.ts";
import { ProgressRing } from "./ProgressRing.tsx";

/** the label of how often something is charged */
export function usePeriodName() {
  const t = useT();
  return (months: number): string => {
    const known: Record<number, string> = {
      "-1": "daily",
      0: "once",
      1: "monthly",
      3: "quarterly",
      6: "semiannual",
      12: "yearly",
    };
    const key = known[months];
    return key ? t(`period.${key}`) : t("period.every", { n: months });
  };
}

const capital = (text: string): string => text.charAt(0).toLocaleUpperCase() + text.slice(1);

export function SubscriptionRow({
  row,
  today,
  onOpen,
  onPay,
  onEdit,
  onArchive,
}: {
  row: Row;
  today: string;
  onOpen: () => void;
  onPay: () => void;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const t = useT();
  const format = useFormat();
  const archived = row.status === "archived";
  const share = archived ? 0 : progressOf(row, today);
  let note: string;
  if (archived) {
    note = t("row.archived");
  } else if (row.balance !== null) {
    const rest = remainingBalance(row.amount, row.balance, row.next_on, today);
    note = t("row.balanceNote", {
      sum: format.money(Math.round(rest), row.currency),
      days: Math.floor(rest / row.amount),
    });
  } else {
    const lead = row.trial_until ? `${t("row.trialEnds")} ` : "";
    note = `${lead}${capital(format.when(row.due, today))}, ${format.short(row.due)}`;
  }
  const unit = unitOf(row.interval_months, t);
  return (
    <div className="flex items-center">
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "hover:bg-track focus-visible:ring-ring flex min-h-[70px] min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 pr-1 pl-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset",
          archived && "opacity-60",
        )}
      >
        <ProgressRing progress={share} late={row.status === "overdue"}>
          <Mark look={row} size="sm" className="size-9 rounded-full" />
        </ProgressRing>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[15px] leading-snug font-medium">{row.name}</span>
          <span
            className={cn(
              "truncate text-[13px]",
              row.status === "overdue" ? "text-danger" : "text-muted-foreground",
            )}
          >
            {note}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
          <span className="text-[15px] font-medium tabular-nums">
            {format.money(row.amount, row.currency)}
          </span>
          <span className="text-meta font-mono text-xs">{unit}</span>
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="mr-1.5 shrink-0"
              aria-label={`${t("menu.more")}: ${row.name}`}
            />
          }
        >
          <DotsThree weight="bold" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {!archived && (
            <DropdownMenuItem onClick={onPay}>
              <Receipt weight="duotone" />
              {t(row.balance !== null ? "row.topUp" : "row.pay")}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={onEdit}>
            <PencilSimple weight="duotone" />
            {t("edit")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onArchive}>
            {archived ? <ArrowCounterClockwise weight="duotone" /> : <Archive weight="duotone" />}
            {t(archived ? "detail.restore" : "detail.archive")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function unitOf(
  months: number,
  t: (key: string, params?: Record<string, number>) => string,
): string {
  if (months === -1) return t("unit.day");
  if (months === 0) return t("unit.once");
  if (months === 1) return t("unit.month");
  if (months === 6) return t("unit.half");
  if (months === 12) return t("unit.year");
  return t("unit.months", { n: months });
}
