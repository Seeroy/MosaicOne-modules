import { periodSpend, SPEND_GROUPS } from "../../domain/spend.ts";
import { bars, section, table, type Block } from "./blocks.ts";
import type { ReportData } from "./data.ts";
import type { Format } from "./format.ts";

const MONTHS = 12;

export function spending({ stats }: ReportData, f: Format): Block[] {
  const { t } = f;
  const spend = periodSpend(stats);
  const groups = SPEND_GROUPS.filter((group) => spend[group] > 0);
  if (groups.length === 0) return [];
  const largest = Math.max(...groups.map((group) => spend[group]));
  const months = stats.months.slice(-MONTHS).filter((month) => month.total > 0 || month.distanceKm);
  return [
    section(t("pdf.spending")),
    bars(
      groups.map((group) => ({
        label: t(`spend.${group}`),
        value: f.money(spend[group]),
        share: spend[group] / largest,
      })),
    ),
    section(t("pdf.months")),
    table(
      [
        { title: t("pdf.month"), width: "*" },
        { title: t("pdf.distance"), width: "auto", right: true },
        { title: t("spend.fuel"), width: "auto", right: true },
        { title: t("pdf.spent"), width: "auto", right: true },
      ],
      months.map((month) => [
        f.month(month.key),
        f.km(month.distanceKm),
        f.money(month.byType.fuel ?? 0),
        f.money(month.total),
      ]),
    ),
  ];
}

export function fuel({ stats }: ReportData, f: Format): Block[] {
  const { t } = f;
  if (stats.fuel.fills === 0) return [];
  return [
    section(t("pdf.fuel")),
    {
      text: t("pdf.fuelLine", {
        n: f.number(stats.fuel.fills),
        liters: f.number(stats.fuel.volumeMl / 1000),
        price: f.money(stats.fuel.pricePerLiter),
        consumption: f.per100(stats.consumption.average),
      }),
      margin: [0, 0, 0, 8],
    },
    table(
      [
        { title: t("pdf.station"), width: "*" },
        { title: t("pdf.fills"), width: "auto", right: true },
        { title: t("fields.pricePerLiter"), width: "auto", right: true },
        { title: t("pdf.consumption"), width: "auto", right: true },
      ],
      stats.stations.map((station) => [
        station.name ?? t("pdf.otherStations"),
        f.number(station.fills),
        f.money(station.pricePerLiter),
        f.per100(station.litersPer100),
      ]),
    ),
  ];
}
