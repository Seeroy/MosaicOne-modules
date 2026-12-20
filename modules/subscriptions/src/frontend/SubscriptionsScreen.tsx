import { useT, useToast } from "@mosaic/sdk/frontend";
import { ChipRail } from "@mosaic/ui/components/chip-rail";
import { Page, PageHeader } from "@mosaic/ui/components/page";
import { SearchField } from "@mosaic/ui/components/search-field";
import { Segmented } from "@mosaic/ui/components/segmented";
import { SelectField } from "@mosaic/ui/components/select-field";
import { ListCard } from "@mosaic/ui/components/list-card";
import { Button } from "@mosaic/ui/components/ui/button";
import {
  Archive,
  ArrowsDownUp,
  CalendarBlank,
  Clock,
  Hourglass,
  ListBullets,
  Plus,
  Rows,
  Stack,
  Tag,
  Warning,
  Lightning,
  Package,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import type { Subscription } from "../contract.ts";
import { CATEGORIES } from "../catalog.ts";
import { DetailPanel } from "./DetailPanel.tsx";
import { categoryLabel, HORIZONS, horizonOf, type Row, rowOf, saveBody, sumBy } from "./model.ts";
import { usePref } from "./prefs.ts";
import { RenewDialog } from "./RenewDialog.tsx";
import { SubscriptionForm } from "./SubscriptionForm.tsx";
import { SubscriptionRow } from "./SubscriptionRow.tsx";
import { Summary } from "./Summary.tsx";
import { useFormat } from "./format.ts";
import { useOverview, useSave } from "./use-overview.ts";

const FILTERS = ["all", "soon", "overdue", "trial", "daily", "once", "archived"] as const;
const SORTS = ["date", "price", "name"] as const;
const GROUPS = ["status", "category", "none"] as const;
type Filter = (typeof FILTERS)[number];

const matches: Record<Filter, (row: Row) => boolean> = {
  all: (row) => row.status !== "archived",
  soon: (row) => row.status === "soon" || row.status === "overdue",
  overdue: (row) => row.status === "overdue",
  trial: (row) => row.status !== "archived" && row.trial_until !== null,
  daily: (row) => row.status !== "archived" && row.balance !== null,
  once: (row) => row.status !== "archived" && row.interval_months === 0,
  archived: (row) => row.status === "archived",
};

const FILTER_ICON = {
  all: Stack,
  soon: Clock,
  overdue: Warning,
  trial: Hourglass,
  daily: Lightning,
  once: Package,
  archived: Archive,
};

export function SubscriptionsScreen() {
  const t = useT();
  const toast = useToast();
  const format = useFormat();
  const overview = useOverview();
  const archive = useSave("/subscription");
  const [filter, setFilter] = usePref<Filter>("filter", "all", (raw) =>
    FILTERS.find((one) => one === raw),
  );
  const [sort, setSort] = usePref<(typeof SORTS)[number]>("sort", "date", (raw) =>
    SORTS.find((one) => one === raw),
  );
  const [group, setGroup] = usePref<(typeof GROUPS)[number]>("group", "status", (raw) =>
    GROUPS.find((one) => one === raw),
  );
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<Subscription | "new">();
  const [pay, setPay] = useState<Row>();
  const [openId, setOpenId] = useState<string>();
  const data = overview.data;
  const today = data?.today ?? "";
  const rows = useMemo(
    () => data?.subscriptions.map((item) => rowOf(item, data.today)) ?? [],
    [data],
  );
  const needle = search.trim().toLocaleLowerCase();
  const shown = rows
    .filter(
      (row) =>
        matches[filter](row) &&
        [row.name, row.category, row.method, row.note].some((value) =>
          value.toLocaleLowerCase().includes(needle),
        ),
    )
    .toSorted((a, b) =>
      sort === "price"
        ? b.month - a.month || a.name.localeCompare(b.name)
        : sort === "name"
          ? a.name.localeCompare(b.name)
          : a.due.localeCompare(b.due) || a.name.localeCompare(b.name),
    );
  const sections = sectionsOf(shown, filter === "archived" ? "none" : group, t);
  const count = (name: Filter): number => rows.filter(matches[name]).length;
  const counts: Record<Filter, number> = {
    all: count("all"),
    soon: count("soon"),
    overdue: count("overdue"),
    trial: count("trial"),
    daily: count("daily"),
    once: count("once"),
    archived: count("archived"),
  };
  const options = FILTERS.filter(
    (name) => name === "all" || name === filter || counts[name] > 0,
  ).map((name) => ({
    value: name,
    label: `${t(`filter.${name}`)} ${counts[name]}`,
    icon: FILTER_ICON[name],
  }));
  const opened = rows.find((row) => row.id === openId);
  const month = sumBy(
    shown.filter((row) => row.status !== "archived"),
    (row) => row.month,
  );
  return (
    <Page>
      <PageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button variant="primary" disabled={!data} onClick={() => setEdit("new")}>
            <Plus weight="bold" />
            {t("add")}
          </Button>
        }
      />
      {data && rows.length > 0 && <Summary rows={rows} today={data.today} />}
      {overview.isPending && <p role="status">{t("loading")}</p>}
      {overview.isError && (
        <Button variant="outline" className="self-start" onClick={() => void overview.refetch()}>
          {t("retry")}
        </Button>
      )}
      {data && rows.length === 0 && (
        <div className="border-border rounded-card flex flex-col items-center gap-3 border border-dashed px-6 py-14 text-center">
          <Stack weight="duotone" className="text-accent-text size-10" />
          <p className="text-lg font-semibold">{t("empty.title")}</p>
          <p className="text-muted-foreground max-w-sm text-sm">{t("empty.text")}</p>
          <Button variant="primary" onClick={() => setEdit("new")}>
            <Plus weight="bold" />
            {t("add")}
          </Button>
        </div>
      )}
      {data && rows.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <SearchField
              value={search}
              onChange={setSearch}
              label={t("search")}
              className="basis-full sm:basis-60 sm:flex-none"
            />
            <SelectField
              aria-label={t("sort.label")}
              icon={ArrowsDownUp}
              className="w-auto min-w-44"
              value={sort}
              onValueChange={(next) => setSort(SORTS.find((name) => name === next) ?? "date")}
              options={SORTS.map((name) => ({ value: name, label: t(`sort.${name}`) }))}
            />
            <Segmented
              label={t("group.label")}
              value={group}
              onChange={setGroup}
              options={[
                { value: "status", label: t("group.status"), icon: CalendarBlank },
                { value: "category", label: t("group.category"), icon: Tag },
                { value: "none", label: t("group.none"), icon: ListBullets },
              ]}
              className="max-sm:hidden"
            />
          </div>
          <ChipRail
            label={t("filter.label")}
            options={options}
            value={filter}
            onChange={(next) => next && setFilter(next)}
          />
          {shown.length === 0 && (
            <p className="text-muted-foreground flex items-center gap-2 py-6 text-sm">
              <Rows className="size-5" />
              {t(needle ? "nothingFound" : "nothingHere")}
            </p>
          )}
          <div className="gap-x-6 lg:columns-2">
            {sections.map((section) => (
              <section key={section.key} className="mb-6 flex break-inside-avoid flex-col gap-2">
                {section.title && (
                  <h2 className="flex items-baseline gap-2 px-2 text-lg font-semibold">
                    {section.title}
                    <span className="text-meta text-[15px] font-normal">{section.rows.length}</span>
                    <span className="text-muted-foreground ml-auto font-mono text-[13px] font-normal tabular-nums">
                      {sumBy(section.rows, (row) => row.amount)
                        .map(([currency, total]) => format.money(total, currency))
                        .join(" · ")}
                    </span>
                  </h2>
                )}
                <ListCard>
                  {section.rows.map((row) => (
                    <SubscriptionRow
                      key={row.id}
                      row={row}
                      today={today}
                      onOpen={() => setOpenId(row.id)}
                      onPay={() => setPay(row)}
                      onEdit={() => setEdit(row)}
                      onArchive={() =>
                        archive.mutate(saveBody(row, { archived: row.status !== "archived" }), {
                          onError: (error) => toast.fail(error),
                        })
                      }
                    />
                  ))}
                </ListCard>
              </section>
            ))}
          </div>
          {shown.length > 0 && month.length > 0 && filter !== "archived" && (
            <p className="text-muted-foreground px-1 text-[13px]">
              {t("listTotal", {
                n: shown.length,
                sum: month
                  .map(([currency, total]) => format.money(Math.round(total), currency))
                  .join(" · "),
              })}
            </p>
          )}
        </>
      )}
      {data && opened && (
        <DetailPanel
          row={opened}
          data={data}
          onClose={() => setOpenId(undefined)}
          onEdit={() => setEdit(opened)}
          onPay={() => setPay(opened)}
        />
      )}
      {data && edit && (
        <SubscriptionForm
          item={edit === "new" ? undefined : edit}
          all={data.subscriptions}
          today={data.today}
          onClose={() => setEdit(undefined)}
        />
      )}
      {data && pay && (
        <RenewDialog item={pay} today={data.today} onClose={() => setPay(undefined)} />
      )}
    </Page>
  );
}

function sectionsOf(
  rows: readonly Row[],
  group: (typeof GROUPS)[number],
  t: (key: string, params?: Record<string, string | number>) => string,
): Array<{ key: string; title: string | undefined; rows: Row[] }> {
  if (group === "none")
    return rows.length > 0 ? [{ key: "all", title: undefined, rows: [...rows] }] : [];
  if (group === "status") {
    return HORIZONS.map((horizon) => ({
      key: horizon,
      title: t(`horizon.${horizon}`),
      rows: rows.filter((row) => horizonOf(row) === horizon),
    })).filter((section) => section.rows.length > 0);
  }
  const by = new Map<string, Row[]>();
  for (const row of rows) by.set(row.category, [...(by.get(row.category) ?? []), row]);
  return [...by]
    .map(([category, list]) => ({
      key: category || "-",
      title: category ? categoryLabel(t, category, CATEGORIES) : t("category.none"),
      rows: list,
    }))
    .toSorted((a, b) => a.title.localeCompare(b.title));
}
