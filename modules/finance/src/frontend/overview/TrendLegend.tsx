import { useT } from "@mosaic/sdk/frontend";

export function TrendLegend() {
  const t = useT();
  return (
    <ul className="text-muted-foreground flex gap-4 text-xs">
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="bg-chart size-2.5 rounded-[3px]" />
        {t("trend.expense")}
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="bg-meta/45 size-2.5 rounded-[3px]" />
        {t("trend.income")}
      </li>
    </ul>
  );
}
