import { useLocale, useT } from "@mosaic/sdk/frontend";
import { useState } from "react";
import type { PaceData } from "../../shared/screens-contract.ts";
import { Columns } from "../charts/Columns.tsx";
import { monthName, number } from "../common/format.ts";
import { Section } from "../common/Section.tsx";

export function PaceChart({ months }: { months: PaceData["months"] }) {
  const t = useT();
  const locale = useLocale();
  const [picked, setPicked] = useState<string>();
  const month = months.find((item) => item.key === picked) ?? months.at(-1);
  if (!month) return null;
  const said = (item: PaceData["months"][number]) =>
    `${monthName(item.key, locale)}: ${t("summary.perDay", { n: number(item.kmPerDay, locale, 1) })}`;
  return (
    <Section title={t("pace.months")}>
      <Columns
        label={t("pace.months")}
        selected={month.key}
        onSelect={setPicked}
        columns={months.map((item) => ({
          key: item.key,
          tick: monthName(item.key, locale, "short"),
          said: said(item),
          total: item.kmPerDay,
          segments: [{ key: "km", value: item.kmPerDay, fill: "bg-primary" }],
        }))}
      />
      <p aria-live="polite" className="text-sm first-letter:uppercase">
        {said(month)}
      </p>
    </Section>
  );
}
