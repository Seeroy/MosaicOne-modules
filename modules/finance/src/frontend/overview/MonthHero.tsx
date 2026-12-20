import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Card } from "@mosaic/ui/components/ui/card";
import type { Overview } from "../../shared/contract.ts";
import { ForeignNote } from "../common/ForeignNote.tsx";
import { money } from "../common/format.ts";
import { MonthSwitcher } from "../common/MonthSwitcher.tsx";
import { DayBars } from "./DayBars.tsx";

/** The month as the head of a ledger: what was spent, large, then what came in and what is left */
export function MonthHero({
  overview,
  current,
  onMonth,
}: {
  overview: Overview;
  current: string;
  onMonth: (month: string) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const { base, expense, income, before, month } = overview;
  const text = (minor: number, signed = false): string => money(minor, base, locale, { signed });
  const change = expense - before;
  const compared = month === current ? "hero.sameDays" : "hero.monthBefore";

  return (
    <Card className="gap-4 p-4 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-muted-foreground font-mono text-xs">{t("hero.spent")}</h2>
        <MonthSwitcher month={month} current={current} onChange={onMonth} />
      </header>
      <div className="flex flex-col gap-1">
        <p className="font-mono text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
          {text(expense)}
        </p>
        {before > 0 && (
          <p className="text-muted-foreground text-[13px]">
            {t(`${compared}.${change > 0 ? "more" : change < 0 ? "less" : "equal"}`, {
              sum: text(Math.abs(change)),
            })}
          </p>
        )}
      </div>
      <dl className="border-border grid grid-cols-2 gap-3 border-y border-dashed py-3">
        <div>
          <dt className="text-muted-foreground text-xs">{t("hero.income")}</dt>
          <dd className="font-mono text-lg tabular-nums">{text(income)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-xs">{t("hero.net")}</dt>
          <dd
            className={`font-mono text-lg tabular-nums ${income - expense < 0 ? "text-danger" : ""}`}
          >
            {text(income - expense, true)}
          </dd>
        </div>
      </dl>
      <DayBars days={overview.byDay} currency={base} today={overview.today} />
      <ForeignNote unconverted={overview.unconverted} ratesDay={overview.ratesDay} />
    </Card>
  );
}
