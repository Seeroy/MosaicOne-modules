import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { EstimateView } from "../../shared/insurance-contract.ts";
import { dayText, wholeMoney } from "../common/format.ts";
import { Section } from "../common/Section.tsx";

export function EstimateCard({ estimate, currency }: { estimate: EstimateView; currency: string }) {
  const t = useT();
  const locale = useLocale();
  const sum = (value: number) => wholeMoney(value, currency, locale);
  const { expected, min, max, difference, missing } = estimate;
  const range = min !== null && max !== null ? `${sum(min)} - ${sum(max)}` : "-";
  return (
    <Section title={t("insurance.estimate")}>
      <p className="font-mono text-3xl font-semibold tracking-tight tabular-nums">
        {expected === null ? range : `≈ ${sum(expected)}`}
      </p>
      <p className="text-muted-foreground text-xs">
        {t("insurance.from", { date: dayText(estimate.startsOn, locale) })}
        {expected !== null && min !== null && max !== null && `, ${range}`}
      </p>
      {difference !== null && difference !== 0 && (
        <p className={`text-sm font-medium ${difference < 0 ? "text-success" : "text-warn"}`}>
          {t(difference < 0 ? "insurance.cheaper" : "insurance.dearer", {
            sum: sum(Math.abs(difference)),
          })}
        </p>
      )}
      {missing.length > 0 && (
        <div className="text-sm">
          <p className="font-medium">{t("insurance.missing")}</p>
          <ul className="text-muted-foreground list-inside list-disc text-xs">
            {missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-meta text-xs">{estimate.source}</p>
    </Section>
  );
}
