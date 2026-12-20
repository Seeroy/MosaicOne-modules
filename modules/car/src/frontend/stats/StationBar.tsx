import { useLocale, useT } from "@mosaic/sdk/frontend";
import { Progress } from "@mosaic/ui/components/ui/progress";
import type { StationView } from "../../shared/screens-contract.ts";
import { money, number } from "../common/format.ts";

export function StationBar({
  station,
  currency,
  share,
  cheapest,
}: {
  station: StationView;
  currency: string;
  share: number;
  cheapest: boolean;
}) {
  const t = useT();
  const locale = useLocale();
  const about = [
    t("stats.fills", { n: station.fills }),
    station.litersPer100 === null
      ? ""
      : t("units.per100", { n: number(station.litersPer100, locale, 1) }),
    cheapest ? t("stats.cheapest") : "",
  ].filter(Boolean);
  return (
    <li className="flex flex-col gap-1">
      <p className="flex items-baseline gap-2 text-sm">
        <span className="min-w-0 flex-1 truncate">{station.name ?? t("stats.noStation")}</span>
        <span className="font-mono tabular-nums">
          {station.pricePerLiter !== null && money(station.pricePerLiter, currency, locale)}
        </span>
      </p>
      <Progress value={share * 100} indicatorClassName={cheapest ? "bg-success" : "bg-primary"} />
      <p className="text-meta text-xs">{about.join(", ")}</p>
    </li>
  );
}
