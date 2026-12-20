import { useT } from "@mosaic/sdk/frontend";
import { Disclosure } from "@mosaic/ui/components/disclosure";
import { ChartBar } from "@phosphor-icons/react";
import type { CategoryView } from "../../shared/contract.ts";
import { UNLISTED, UNSORTED } from "../../shared/kinds.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { useSeries } from "../common/series.ts";
import type { ColumnData } from "./Column.tsx";
import { DataTable } from "./DataTable.tsx";
import { Legend } from "./Legend.tsx";
import { StackedColumns } from "./StackedColumns.tsx";

export function ChartCard({
  title,
  columns,
  categories,
  onPick,
}: {
  title: string;
  columns: readonly ColumnData[];
  categories: readonly CategoryView[];
  onPick?: ((key: string) => void) | undefined;
}) {
  const t = useT();
  const series = useSeries(categories);
  const used = new Set(columns.flatMap((column) => column.parts.map((part) => part.key)));
  const parts = [...categories.map((category) => category.id), UNSORTED, UNLISTED].filter((key) =>
    used.has(key),
  );
  return (
    <SectionCard icon={ChartBar} title={title}>
      <div className="pt-4">
        <StackedColumns columns={columns} series={series} label={title} onPick={onPick} />
      </div>
      <Legend items={parts.map(series)} />
      <Disclosure title={t("chart.table")} titleClassName="text-muted-foreground text-xs">
        <DataTable columns={columns} series={series} parts={parts} />
      </Disclosure>
    </SectionCard>
  );
}
