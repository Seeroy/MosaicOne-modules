import { useT } from "@mosaic/sdk/frontend";
import { Metric } from "@mosaic/ui/components/metric";
import { Card } from "@mosaic/ui/components/ui/card";
import { CalendarCheck, CalendarDots, Stack, Wallet } from "@phosphor-icons/react";
import { useFormat } from "./format.ts";
import { type Row, sumBy } from "./model.ts";

/** what the subscriptions cost: a month, a year, and what is charged next */
export function Summary({ rows, today }: { rows: readonly Row[]; today: string }) {
  const t = useT();
  const format = useFormat();
  const active = rows.filter((row) => row.status !== "archived");
  const months = sumBy(active, (row) => row.month);
  const [main, ...others] = months;
  const next = active
    .filter((row) => row.left >= 0)
    .toSorted((a, b) => a.due.localeCompare(b.due))[0];
  const trials = active.filter((row) => row.trial_until !== null).length;
  const rest = others.map(([currency, total]) => format.money(Math.round(total), currency));
  return (
    <Card className="p-5">
      <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label={t("summary.month")}
          value={main ? format.money(Math.round(main[1]), main[0]) : "—"}
          color="subscriptions"
          icon={Wallet}
          note={rest.length > 0 ? `+ ${rest.join(" · ")}` : undefined}
          className="lg:border-l-0 lg:pl-0"
        />
        <Metric
          label={t("summary.year")}
          value={main ? format.money(Math.round(main[1] * 12), main[0]) : "—"}
          color="subscriptions"
          icon={CalendarDots}
          note={
            rest.length > 0
              ? `+ ${others.map(([c, total]) => format.money(Math.round(total * 12), c)).join(" · ")}`
              : undefined
          }
        />
        <Metric
          label={t("summary.next")}
          value={next ? format.when(next.due, today) : "—"}
          color="subscriptions"
          icon={CalendarCheck}
          note={
            next
              ? `${next.name} · ${format.money(next.amount, next.currency)}`
              : t("summary.noNext")
          }
        />
        <Metric
          label={t("summary.active")}
          value={String(active.length)}
          color="subscriptions"
          icon={Stack}
          note={trials > 0 ? t("summary.trials", { n: trials }) : undefined}
        />
      </dl>
    </Card>
  );
}
