import { useLocale, useT } from "@mosaic/sdk/frontend";
import type { StationView } from "../../shared/screens-contract.ts";
import { money } from "../common/format.ts";
import { Section } from "../common/Section.tsx";
import { StationBar } from "./StationBar.tsx";

const least = (values: ReadonlyArray<number | null>): number | undefined => {
  const known = values.filter((value) => value !== null);
  return known.length > 0 ? Math.min(...known) : undefined;
};

export function StationsCard({
  stations,
  currency,
}: {
  stations: readonly StationView[];
  currency: string;
}) {
  const t = useT();
  const locale = useLocale();
  const priced = stations.filter((station) => station.pricePerLiter !== null);
  if (priced.length === 0) return null;
  const top = Math.max(...priced.map((station) => station.pricePerLiter ?? 0));
  const cheapest = least(priced.map((station) => station.pricePerLiter));
  const thrifty = least(priced.map((station) => station.costPerKm));
  const best = priced.find((station) => station.costPerKm === thrifty && thrifty !== undefined);
  return (
    <Section title={t("stats.stations")} className="lg:col-span-2">
      <ul className="flex flex-col gap-2">
        {priced.map((station) => (
          <StationBar
            key={station.name ?? ""}
            station={station}
            currency={currency}
            share={(station.pricePerLiter ?? 0) / top}
            cheapest={station.pricePerLiter === cheapest}
          />
        ))}
      </ul>
      {best?.name && thrifty !== undefined && (
        <p className="text-sm">
          {t("stats.verdict", { name: best.name, sum: money(thrifty, currency, locale) })}
        </p>
      )}
    </Section>
  );
}
