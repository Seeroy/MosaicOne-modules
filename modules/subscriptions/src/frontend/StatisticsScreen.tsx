import { useT } from "@mosaic/sdk/frontend";
import { ChipRail } from "@mosaic/ui/components/chip-rail";
import { ListCard } from "@mosaic/ui/components/list-card";
import { ListRow } from "@mosaic/ui/components/list-row";
import { Metric } from "@mosaic/ui/components/metric";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { Segmented } from "@mosaic/ui/components/segmented";
import { Button } from "@mosaic/ui/components/ui/button";
import { Card } from "@mosaic/ui/components/ui/card";
import { SERIES_TONE } from "@mosaic/ui/lib/series";
import {
  CalendarBlank,
  CalendarCheck,
  CalendarDots,
  ChartBar,
  Receipt,
  Wallet,
} from "@phosphor-icons/react";
import { CATEGORIES, TONES } from "../catalog.ts";
import { addDays, nextRenewal } from "../dates.ts";
import { Donut, MonthBars, type Slice } from "./charts.tsx";
import { useFormat } from "./format.ts";
import { Mark } from "./Mark.tsx";
import { categoryLabel, rowOf, sumBy } from "./model.ts";
import { usePref } from "./prefs.ts";
import { Section } from "./Section.tsx";
import { useOverview } from "./use-overview.ts";

const SPANS = ["month", "quarter", "year", "all"] as const;
const WINDOW = 30;
const SLICES = 6;

function monthsBack(today: string, count: number): string[] {
  const year = Number(today.slice(0, 4));
  const month = Number(today.slice(5, 7));
  return Array.from({ length: count }, (_, step) => {
    const at = new Date(Date.UTC(year, month - 1 - (count - 1 - step), 1));
    return at.toISOString().slice(0, 7);
  });
}

export function StatisticsScreen() {
  const t = useT();
  const format = useFormat();
  const overview = useOverview();
  const [span, setSpan] = usePref<(typeof SPANS)[number]>("span", "year", (raw) =>
    SPANS.find((one) => one === raw),
  );
  const [picked, setPicked] = usePref<string>("currency", "", (raw) => raw);
  const data = overview.data;
  const today = data?.today ?? "";
  const rows = data?.subscriptions.map((item) => rowOf(item, today)) ?? [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const currencies = sumBy(data?.payments ?? [], (payment) => payment.amount).map(([code]) => code);
  const monthly = sumBy(
    rows.filter((row) => row.status !== "archived"),
    (row) => row.month,
  ).map(([code]) => code);
  const known = [...new Set([...currencies, ...monthly])];
  const currency = known.includes(picked) ? picked : (known[0] ?? "RUB");
  const from =
    span === "month"
      ? `${today.slice(0, 7)}-01`
      : span === "quarter"
        ? `${monthsBack(today, 3)[0]}-01`
        : span === "year"
          ? `${monthsBack(today, 12)[0]}-01`
          : "0000-00-00";
  const paid = (data?.payments ?? []).filter(
    (payment) => payment.currency === currency && payment.paid_on >= from,
  );
  const total = paid.reduce((sum, payment) => sum + payment.amount, 0);
  const first = paid.reduce(
    (min, payment) => (payment.paid_on < min ? payment.paid_on : min),
    today,
  );
  const spanMonths =
    span === "all"
      ? Math.max(1, monthsBetween(first, today))
      : { month: 1, quarter: 3, year: 12 }[span];
  const planned = rows
    .filter((row) => row.status !== "archived" && row.currency === currency)
    .reduce((sum, row) => sum + row.month, 0);

  const spentBy = (key: (payment: (typeof paid)[number]) => string) => {
    const map = new Map<string, number>();
    for (const payment of paid)
      map.set(key(payment), (map.get(key(payment)) ?? 0) + payment.amount);
    return [...map].toSorted((a, b) => b[1] - a[1]);
  };
  const categories = spentBy((payment) => byId.get(payment.subscription_id)?.category ?? "");
  const slices: Slice[] = categories.slice(0, SLICES).map(([key, value], at) => ({
    key: key || "-",
    label: key ? categoryLabel(t, key, CATEGORIES) : t("category.none"),
    value,
    tone: TONES[at] ?? 7,
  }));
  const rest = categories.slice(SLICES).reduce((sum, [, value]) => sum + value, 0);
  if (rest > 0) slices.push({ key: "rest", label: t("stats.other"), value: rest, tone: 7 });
  const top = spentBy((payment) => payment.subscription_id).slice(0, 8);

  const months = monthsBack(today, 12).map((key) => ({
    key,
    label: format.month(`${key}-01`),
    current: key === today.slice(0, 7),
    value: (data?.payments ?? [])
      .filter((payment) => payment.currency === currency && payment.paid_on.startsWith(key))
      .reduce((sum, payment) => sum + payment.amount, 0),
  }));

  const horizon = addDays(today, WINDOW);
  const coming = rows
    .filter((row) => row.status !== "archived" && row.currency === currency)
    .flatMap((row) => {
      const days: string[] = [];
      let day = row.due;
      while (day <= horizon && days.length < 12) {
        days.push(day);
        if (row.interval_months <= 0 || row.balance !== null) break;
        day = nextRenewal(
          day,
          row.interval_months,
          row.trial_until ? Number(row.trial_until.slice(-2)) : row.anchor_day,
        );
      }
      return days.map((due) => ({ row, due }));
    })
    .toSorted((a, b) => a.due.localeCompare(b.due) || a.row.name.localeCompare(b.row.name));
  const comingSum = coming
    .filter(({ row }) => row.balance === null)
    .reduce((sum, { row }) => sum + row.amount, 0);

  return (
    <Page>
      <PageHeader title={t("statistics")} subtitle={t("stats.subtitle")} />
      {overview.isPending && <p role="status">{t("loading")}</p>}
      {overview.isError && (
        <Button variant="outline" className="self-start" onClick={() => void overview.refetch()}>
          {t("retry")}
        </Button>
      )}
      {data && known.length === 0 && (
        <p className="text-muted-foreground flex items-center gap-2 py-6 text-sm">
          <ChartBar className="size-5" />
          {t("stats.empty")}
        </p>
      )}
      {data && known.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              label={t("stats.span")}
              value={span}
              onChange={setSpan}
              options={[
                { value: "month", label: t("stats.month"), icon: CalendarBlank },
                { value: "quarter", label: t("stats.quarter"), icon: CalendarDots },
                { value: "year", label: t("stats.year"), icon: CalendarCheck },
                { value: "all", label: t("stats.all"), icon: ChartBar },
              ]}
            />
            {known.length > 1 && (
              <ChipRail
                label={t("stats.currency")}
                value={currency}
                onChange={(next) => next && setPicked(next)}
                options={known.map((code) => ({ value: code, label: code }))}
              />
            )}
          </div>
          <Card className="p-5">
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Metric
                label={t("stats.spent")}
                value={format.money(total, currency)}
                color="subscriptions"
                icon={Wallet}
                note={t("stats.payments", { n: paid.length })}
                className="lg:border-l-0 lg:pl-0"
              />
              <Metric
                label={t("stats.average")}
                value={format.money(Math.round(total / spanMonths), currency)}
                color="subscriptions"
                icon={CalendarDots}
                note={t("stats.perMonth")}
              />
              <Metric
                label={t("stats.planned")}
                value={format.money(Math.round(planned), currency)}
                color="subscriptions"
                icon={CalendarCheck}
                note={t("stats.plannedYear", {
                  sum: format.money(Math.round(planned * 12), currency),
                })}
              />
              <Metric
                label={t("stats.coming")}
                value={format.money(comingSum, currency)}
                color="subscriptions"
                icon={Receipt}
                note={t("stats.comingNote", { n: coming.length, days: WINDOW })}
              />
            </dl>
          </Card>

          <Section title={t("stats.months")}>
            <Card className="p-5">
              <MonthBars months={months} format={(value) => format.money(value, currency)} />
            </Card>
          </Section>

          {slices.length > 0 && (
            <Section title={t("stats.categories")}>
              <Card className="flex flex-col items-center gap-6 p-5 sm:flex-row">
                <Donut
                  slices={slices}
                  label={t("stats.categories")}
                  center={format.money(total, currency)}
                  note={t("stats.total")}
                />
                <ul className="flex w-full min-w-0 flex-1 flex-col gap-2.5">
                  {slices.map((slice) => (
                    <li key={slice.key} className="flex items-center gap-3 text-[14px]">
                      <span
                        aria-hidden="true"
                        className={`size-3 shrink-0 rounded-full bg-(--tone) ${SERIES_TONE[slice.tone]}`}
                      />
                      <span className="min-w-0 flex-1 truncate">{slice.label}</span>
                      <span className="text-muted-foreground tabular-nums">
                        {Math.round((slice.value / total) * 100)}%
                      </span>
                      <span className="w-28 text-right font-medium tabular-nums">
                        {format.money(slice.value, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </Section>
          )}

          {top.length > 0 && (
            <Section title={t("stats.top")}>
              <ListCard>
                {top.map(([id, value]) => {
                  const row = byId.get(id);
                  if (!row) return null;
                  return (
                    <ListRow
                      key={id}
                      lead={<Mark look={row} size="sm" />}
                      title={row.name}
                      note={
                        <span
                          aria-hidden="true"
                          className="bg-track mt-1 block h-1 overflow-hidden rounded-full"
                        >
                          <span
                            style={{ width: `${(value / (top[0]?.[1] ?? 1)) * 100}%` }}
                            className="bg-accent block h-full rounded-full"
                          />
                        </span>
                      }
                      end={format.money(value, currency)}
                    />
                  );
                })}
              </ListCard>
            </Section>
          )}

          {coming.length > 0 && (
            <Section title={t("stats.upcoming", { days: WINDOW })}>
              <ListCard>
                {coming.map(({ row, due }) => (
                  <ListRow
                    key={`${row.id}:${due}`}
                    lead={<Mark look={row} size="sm" />}
                    title={row.name}
                    note={`${format.date(due, today)} · ${format.when(due, today)}`}
                    end={format.money(row.amount, row.currency)}
                  />
                ))}
              </ListCard>
            </Section>
          )}

          <Section title={t("stats.history")}>
            {paid.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("stats.noPayments")}</p>
            ) : (
              <ListCard>
                {paid.slice(0, 50).map((payment) => {
                  const row = byId.get(payment.subscription_id);
                  return (
                    <ListRow
                      key={payment.id}
                      lead={row && <Mark look={row} size="sm" />}
                      title={row?.name ?? "—"}
                      note={format.date(payment.paid_on, today)}
                      end={format.money(payment.amount, payment.currency)}
                    />
                  );
                })}
              </ListCard>
            )}
          </Section>
        </>
      )}
    </Page>
  );
}

const monthIndex = (day: string): number => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));

function monthsBetween(from: string, to: string): number {
  return monthIndex(to) - monthIndex(from) + 1;
}
