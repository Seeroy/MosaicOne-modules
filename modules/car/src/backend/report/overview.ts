import { facts, note, section, table, type Block } from "./blocks.ts";
import type { ReportData } from "./data.ts";
import type { Format } from "./format.ts";

export function overview({ car, summary, stats, journal, madeAt }: ReportData, f: Format): Block[] {
  const { t } = f;
  const first = journal[0];
  const made = [car.make, car.model, car.year].filter(Boolean).join(" ");
  return [
    { text: car.name, style: "title" },
    {
      text: [made, t("pdf.madeOn", { date: f.day(madeAt) })].filter(Boolean).join(" · "),
      style: "sub",
    },
    section(t("pdf.car")),
    facts([
      [t("fields.plate"), car.plate],
      [t("fields.year"), car.year?.toString()],
      [t("fields.color"), car.color],
      [t("fields.bodyType"), car.bodyType && t(`bodyTypes.${car.bodyType}`)],
      [
        t("fields.engineVolume"),
        car.engineCc === null ? null : t("units.liters", { n: f.number(car.engineCc / 1000, 1) }),
      ],
      [t("fields.powerHp"), car.powerHp?.toString()],
      [t("fields.fuelType"), t(`fuelTypes.${car.fuelType}`)],
      [
        t("fields.tankLiters"),
        car.tankLiters === null ? null : t("units.liters", { n: f.number(car.tankLiters) }),
      ],
      [t("fields.odometer"), summary.odometer === null ? null : f.km(summary.odometer)],
      [t("pdf.since"), first && f.day(first.at)],
    ]),
    section(t("pdf.totals")),
    table(
      [
        { title: t("pdf.records"), width: "*" },
        { title: t("pdf.distance"), width: "*" },
        { title: t("pdf.spent"), width: "*" },
        { title: t("pdf.perKm"), width: "*" },
        { title: t("pdf.consumption"), width: "*" },
      ],
      [
        [
          f.number(stats.count),
          f.km(stats.distanceKm),
          f.money(stats.total),
          f.money(stats.costPerKm),
          f.per100(stats.consumption.average),
        ],
      ],
    ),
    note(t("pdf.source")),
  ];
}
