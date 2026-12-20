import { useT } from "@mosaic/sdk/frontend";
import { ChartPieSlice } from "@phosphor-icons/react";
import type { Overview } from "../../shared/contract.ts";
import { SectionCard } from "../common/SectionCard.tsx";
import { useSeries } from "../common/series.ts";
import { CategoryRow } from "./CategoryRow.tsx";

export function CategoryCard({ found }: { found: Overview }) {
  const t = useT();
  const series = useSeries(found.categories);
  return (
    <SectionCard icon={ChartPieSlice} title={t("shares.title")}>
      <ul className="flex flex-col gap-3">
        {found.shares.map((share) => (
          <CategoryRow key={share.key} share={share} series={series(share.key)} />
        ))}
      </ul>
    </SectionCard>
  );
}
